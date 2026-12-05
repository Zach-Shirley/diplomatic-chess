// Presentation for Diplomatic Chess: a badge that marks each Diplomat, goal squares beside an
// arrived Diplomat, win-next-move warnings, a victory glow, move sounds and a status line per
// player. Rules live in diplomatic.ts.
import type { ReactNode } from "react";
import { Handshake, TriangleAlert } from "lucide-react";
import { farRow, findKind, opponentOf, PLAYERS, playerName, type GameState, type MoveLogEntry, type Piece, type Player, type PlayerView, type Square } from "../engine";
import type { SoundName } from "../sound";
import { besideSquares, canStillWin, hasWon, houseRulesOf, winningThreats } from "./diplomatic";

export type VariantUi = {
  pieceBadge?: (view: PlayerView, piece: Piece, square: Square) => ReactNode;
  squareClassName?: (view: PlayerView, square: Square, piece: Piece | null) => string;
  panel?: (state: GameState, view: PlayerView, viewer: Player | null) => ReactNode;
  // The sound for a move just played (`next` is the position after it). null: the standard sound.
  sound?: (next: GameState, entry: MoveLogEntry) => SoundName | null;
};

const same = (a: Square, b: Square) => a.row === b.row && a.col === b.col;

function statusFor(state: GameState, player: Player): { text: string; tone: "dead" | "close" | "far" } {
  const status = state.status;
  if (status.phase === "won") {
    if (status.winner === player) return { text: status.reason === "diplomacy" ? "won by diplomacy." : "won.", tone: "close" };
    return { text: status.reason === "diplomacy" ? "the other Diplomat got there first." : "game over.", tone: "dead" };
  }
  if (status.phase === "draw") return { text: "game drawn.", tone: "dead" };
  if (!canStillWin(state.board, player)) return { text: "can't win (no queen or pawn). Defend!", tone: "dead" };
  const diplomat = findKind(state.board, player, "king");
  if (!diplomat) return { text: "", tone: "far" };
  const rowsLeft = Math.abs(diplomat.row - farRow(player));
  const hasQueen = state.board.some((row) => row.some((piece) => piece?.player === player && piece.kind === "queen"));
  const queenText = hasQueen ? "needs a queen beside it" : "needs a pawn to promote";
  if (rowsLeft === 0) return { text: `Diplomat arrived; ${queenText}.`, tone: "close" };
  return { text: `${rowsLeft} rank${rowsLeft === 1 ? "" : "s"} to go; ${queenText}.`, tone: rowsLeft <= 2 ? "close" : "far" };
}

// The player who just moved, from the log (White moves first).
function lastMover(moveLog: MoveLogEntry[]): Player | null {
  return moveLog.length ? moveLog[moveLog.length - 1].player : null;
}

export const VARIANT_UI: VariantUi = {
  pieceBadge: (_view, piece) =>
    piece.kind === "king" ? (
      <span className="piece-badge diplomat-badge" title="Diplomat">
        <Handshake size="1em" strokeWidth={2.4} />
      </span>
    ) : null,

  squareClassName: (view, square, piece) => {
    const classes: string[] = [];
    for (const player of PLAYERS) {
      const diplomat = findKind(view.board, player, "king");
      if (!diplomat) continue;
      // The winning pair glows once the game is won.
      if (hasWon(view.board, player)) {
        if (same(diplomat, square) || besideSquares(diplomat).some((goal) => same(goal, square) && view.board[goal.row][goal.col]?.kind === "queen" && view.board[goal.row][goal.col]?.player === player)) {
          classes.push("diplomat-victory");
        }
        continue;
      }
      if (diplomat.row === farRow(player) && !(piece && piece.player !== player) && besideSquares(diplomat).some((goal) => same(goal, square))) {
        classes.push(`diplomat-goal goal-${player}`);
      }
    }
    // Warn about the squares where the player who just moved could win next turn.
    const mover = lastMover(view.moveLog);
    if (mover && !hasWon(view.board, mover) && winningThreats(view.board, mover).some((threat) => same(threat, square))) classes.push("diplomat-threat");
    return classes.join(" ");
  },

  panel: (state) => {
    const house = houseRulesOf(state);
    const toMove = state.currentPlayer;
    const threatened = state.status.phase === "playing" && winningThreats(state.board, opponentOf(toMove)).length > 0;
    return (
      <div className="diplomat-status">
        <p className="diplomat-status-title">Goal: your Diplomat on the enemy back rank, your queen beside it</p>
        {PLAYERS.map((player) => {
          const status = statusFor(state, player);
          return (
            <p key={player} className={`diplomat-status-line tone-${status.tone}`}>
              <strong>{playerName(player)}:</strong> {status.text}
            </p>
          );
        })}
        {house.strict || house.castling ? (
          <p className="diplomat-house-rules">
            House rules: {[house.strict ? "strict draws" : "", house.castling ? "castling" : ""].filter(Boolean).join(", ")}
          </p>
        ) : null}
        {threatened ? (
          <p className="diplomat-warning" role="status">
            <TriangleAlert size="1.05em" strokeWidth={2.4} aria-hidden="true" />
            {playerName(opponentOf(toMove))} can win next move. {playerName(toMove)}, stop it!
          </p>
        ) : null}
      </div>
    );
  },

  sound: (next, entry) => {
    if (next.status.phase !== "playing") return null;
    if (winningThreats(next.board, entry.player).length) return "threat";
    if (entry.pieceKind === "king" && entry.to?.row === farRow(entry.player)) return "arrive";
    return null;
  }
};
