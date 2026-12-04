// Diplomatic Chess, a variant developed by Samuel Carey & Derrick Fernandez.
// Ruleset: vault spec "02 Projects/Variant Ideas/Diplomatic Chess spec.md", using its recommended resolutions.
//
//   - The king is a Diplomat: it moves one square in any direction, but only onto an empty square.
//     It never captures and is never captured (en passant and promotion captures included). It blocks
//     lines for both colours.
//   - There is no check, checkmate or pin (royal: null), and no castling (spec A5).
//   - Win: at the end of your move, your Diplomat stands on the opponent's back rank and one of your
//     own queens stands directly left or right of it on that rank (spec 2.4, A3, A6, A7).
//   - Draw: when neither side can ever win, meaning neither has a queen or a pawn (spec A1, A10). With
//     `strict` on, the game is drawn as soon as either side is in that state. Also drawn by stalemate,
//     threefold repetition and the fifty-move rule.
import { defineVariant, farRow, findKind, findPieces, opponentOf, playerName, type Board, type GameState, type Player, type Square } from "../engine";

export type DiplomaticOptions = {
  // Draw as soon as EITHER side can no longer win (the literal reading of the video's rule 8).
  strict?: boolean;
};

// The squares beside a diplomat on the same rank.
export function besideSquares(square: Square): Square[] {
  return [square.col - 1, square.col + 1].filter((col) => col >= 0 && col <= 7).map((col) => ({ row: square.row, col }));
}

export function hasWon(board: Board, player: Player): boolean {
  const diplomat = findKind(board, player, "king");
  if (!diplomat || diplomat.row !== farRow(player)) return false;
  return besideSquares(diplomat).some((square) => {
    const piece = board[square.row][square.col];
    return piece?.player === player && piece.kind === "queen";
  });
}

// A player who has no queen and no pawn can never put a queen beside the diplomat (spec A10:
// material only, not positional reachability).
export function canStillWin(board: Board, player: Player): boolean {
  return findPieces(board, (piece) => piece.player === player && (piece.kind === "queen" || piece.kind === "pawn")).length > 0;
}

function chebyshev(a: Square, b: Square) {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col));
}

// How close `player` is to winning, in centipawns. Zero for a side that can no longer win.
function progress(state: GameState, player: Player): number {
  const board = state.board;
  if (!canStillWin(board, player)) return 0;
  const diplomat = findKind(board, player, "king");
  if (!diplomat) return 0;
  const goalRow = farRow(player);
  const rowsLeft = Math.abs(diplomat.row - goalRow);
  // The march: each rank closer is worth more as the diplomat nears the goal.
  let score = [220, 150, 100, 66, 42, 24, 10, 0][rowsLeft];

  // The escort: the nearest own queen to a square beside where the diplomat will stand.
  const target = { row: goalRow, col: diplomat.col };
  const goalSquares = besideSquares(target);
  const queens = findPieces(board, (piece) => piece.player === player && piece.kind === "queen");
  if (queens.length) {
    const nearest = Math.min(...queens.flatMap(({ square }) => goalSquares.map((goal) => chebyshev(square, goal))));
    score += (7 - nearest) * (rowsLeft <= 1 ? 22 : 9);
    // A queen already on the goal rank next to an arrived diplomat cannot happen (that is a win),
    // but a queen sitting on the goal rank is a strong threat.
    if (queens.some(({ square }) => square.row === goalRow)) score += rowsLeft <= 1 ? 60 : 20;
  } else {
    // Pawns are future queens: reward the most advanced one.
    const pawns = findPieces(board, (piece) => piece.player === player && piece.kind === "pawn");
    const best = Math.min(...pawns.map(({ square }) => Math.abs(square.row - goalRow)));
    score = Math.round(score * 0.5) + (7 - best) * 12;
  }
  return score;
}

export function createDiplomaticChess(options: DiplomaticOptions = {}) {
  const strict = Boolean(options.strict);
  return defineVariant({
    id: strict ? "diplomatic-chess-strict" : "diplomatic-chess",
    name: "Diplomatic Chess",
    tagline: "Foundry Chess",
    summary: "The king is now a diplomat: it can't capture or be captured. Walk it to the enemy back rank with your queen beside it to win.",
    pieceNames: { king: "Diplomat" },
    pieceLetters: { king: "D" },
    hideStandardRules: false,
    rules: [
      { title: "The Diplomat", text: "The king is now a Diplomat. It moves one square in any direction, but only onto an empty square: it can never capture." },
      { title: "Untouchable", text: "No piece can capture the Diplomat, not even by en passant or promotion. It still blocks: rooks, bishops and queens cannot pass through it, whichever side it belongs to." },
      { title: "How to win", text: "Get your Diplomat onto your opponent's back rank (rank 8 for White, rank 1 for Black) with one of your own queens on the square directly to its left or right. You win the moment both are true, in either order." },
      { title: "Queens", text: "Any queen counts, including promoted ones. An enemy queen beside your Diplomat does not count, and neither does a queen diagonally next to it or in front of it." },
      { title: "No check", text: "There is no check, checkmate or pinning, and no castling. Every other piece moves and captures as in normal chess." },
      {
        title: "Draws",
        text: strict
          ? "Strict rules: the game is drawn as soon as either player has no queen and no pawn left. Also drawn if the player to move has no legal move, by threefold repetition, or by the fifty-move rule."
          : "A player with no queen and no pawn left can no longer win and must stop the other side instead. When neither player can win, the game is drawn. Also drawn if the player to move has no legal move, by threefold repetition, or by the fifty-move rule."
      }
    ],
    credit: "Diplomatic Chess was developed by Samuel Carey & Derrick Fernandez. This app is an independent implementation of their rules.",

    royal: null,
    startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1",
    pieceValues: { king: 0 },

    pieceMoves(state, piece, from, std, opts) {
      const moves = std.pieceMoves(state, piece, from, opts);
      if (piece.kind !== "king") return moves;
      // Empty squares only, no castling.
      return moves.filter((move) => move.captures.length === 0 && !move.castle);
    },

    canCapture(attacker, target) {
      return target.player !== attacker.player && target.kind !== "king";
    },

    outcome(state, context, std) {
      const mover = opponentOf(state.currentPlayer);
      // Only the side that just moved can newly complete the condition (spec 2.4).
      if (hasWon(state.board, mover)) {
        return { winner: mover, reason: "diplomacy", message: `${playerName(mover)}'s Diplomat reached the back rank with a queen beside it` };
      }
      const whiteAlive = canStillWin(state.board, "white");
      const blackAlive = canStillWin(state.board, "black");
      if (strict ? !whiteAlive || !blackAlive : !whiteAlive && !blackAlive) {
        return { winner: null, reason: "no-way-to-win", message: strict ? "Draw: a player can no longer win" : "Draw: neither player can ever win" };
      }
      return std.outcome(state, context);
    },

    turnPrompt(state) {
      return `${playerName(state.currentPlayer)} to move`;
    },

    evaluate(state, me, std) {
      return std.evaluate(state, me) + progress(state, me) - progress(state, opponentOf(me));
    }
  });
}

export const diplomaticChess = createDiplomaticChess();
export const diplomaticChessStrict = createDiplomaticChess({ strict: true });
