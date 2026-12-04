// Presentation for Diplomatic Chess: a badge that marks each Diplomat, the goal squares beside an
// arrived Diplomat, and a status line per player. Rules live in diplomatic.ts.
import type { ReactNode } from "react";
import { Handshake } from "lucide-react";
import { farRow, findKind, PLAYERS, playerName, type GameState, type Piece, type Player, type PlayerView, type Square } from "../engine";
import { besideSquares, canStillWin } from "./diplomatic";

export type VariantUi = {
  pieceBadge?: (view: PlayerView, piece: Piece, square: Square) => ReactNode;
  squareClassName?: (view: PlayerView, square: Square, piece: Piece | null) => string;
  panel?: (state: GameState, view: PlayerView, viewer: Player | null) => ReactNode;
};

function statusFor(state: GameState, player: Player): { text: string; tone: "dead" | "close" | "far" } {
  const status = state.status;
  if (status.phase === "won") return status.winner === player ? { text: "Won by diplomacy.", tone: "close" } : status.reason === "diplomacy" ? { text: "The other Diplomat arrived first.", tone: "dead" } : { text: "Game over.", tone: "dead" };
  if (status.phase === "draw") return { text: "Game drawn.", tone: "dead" };
  if (!canStillWin(state.board, player)) return { text: "Cannot win: no queen or pawn left. Stop the other side.", tone: "dead" };
  const diplomat = findKind(state.board, player, "king");
  if (!diplomat) return { text: "", tone: "far" };
  const rowsLeft = Math.abs(diplomat.row - farRow(player));
  const hasQueen = state.board.some((row) => row.some((piece) => piece?.player === player && piece.kind === "queen"));
  const queenText = hasQueen ? "needs a queen beside it" : "needs a pawn to promote to a queen";
  if (rowsLeft === 0) return { text: `Diplomat is on the back rank and ${queenText}.`, tone: "close" };
  return { text: `Diplomat is ${rowsLeft} rank${rowsLeft === 1 ? "" : "s"} from the back rank; ${queenText}.`, tone: rowsLeft <= 2 ? "close" : "far" };
}

export const VARIANT_UI: VariantUi = {
  pieceBadge: (_view, piece) =>
    piece.kind === "king" ? (
      <span className="piece-badge diplomat-badge" title="Diplomat">
        <Handshake size="1em" strokeWidth={2.4} />
      </span>
    ) : null,

  squareClassName: (view, square, piece) => {
    for (const player of PLAYERS) {
      // An enemy piece on a goal square does not count, so it gets no outline.
      if (piece && piece.player !== player) continue;
      const diplomat = findKind(view.board, player, "king");
      if (!diplomat || diplomat.row !== farRow(player)) continue;
      if (besideSquares(diplomat).some((goal) => goal.row === square.row && goal.col === square.col)) return `diplomat-goal goal-${player}`;
    }
    return "";
  },

  panel: (state) => (
    <div className="diplomat-status">
      <p className="diplomat-status-title">Goal: Diplomat on the enemy back rank, your queen beside it</p>
      {PLAYERS.map((player) => {
        const status = statusFor(state, player);
        return (
          <p key={player} className={`diplomat-status-line tone-${status.tone}`}>
            <strong>{playerName(player)}:</strong> {status.text}
          </p>
        );
      })}
    </div>
  )
};
