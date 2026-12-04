// Diplomatic Chess rules: diplomat movement, the win condition, the draws and the bot.
import { describe, expect, it } from "vitest";
import { chooseBotMove } from "../src/bot";
import { createEngine, type GameState } from "../src/engine";
import { diplomaticChess, diplomaticChessStrict } from "../src/variant/diplomatic";

const engine = createEngine(diplomaticChess);
const strictEngine = createEngine(diplomaticChessStrict);

const ids = (state: GameState) => engine.legalMoves(state).map((move) => move.id);
const fromSquare = (state: GameState, square: string) => ids(state).filter((id) => id.startsWith(square));

function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

describe("setup", () => {
  it("starts from the standard array with no castling and 20 moves", () => {
    const state = engine.createInitialState();
    expect(state.board[7][4]?.kind).toBe("king");
    expect(state.board[0][4]?.kind).toBe("king");
    expect(ids(state)).toHaveLength(20);
    expect(state.status.phase).toBe("playing");
  });
});

describe("diplomat movement", () => {
  it("steps one square in any of the 8 directions onto empty squares", () => {
    const state = engine.fromFen("4k3/p7/8/8/3K4/8/8/7P w - - 0 1");
    expect(fromSquare(state, "d4").sort()).toEqual(["d4c3", "d4c4", "d4c5", "d4d3", "d4d5", "d4e3", "d4e4", "d4e5"]);
  });

  it("cannot capture: enemy and friendly pieces both block it", () => {
    // Black pawn on d5 and black bishop on e5, white knight on c3.
    const state = engine.fromFen("4k3/p7/8/3pb3/3K4/2N5/8/7P w - - 0 1");
    const moves = fromSquare(state, "d4");
    expect(moves).not.toContain("d4d5");
    expect(moves).not.toContain("d4e5");
    expect(moves).not.toContain("d4c3");
    expect(moves).toContain("d4e4");
  });

  it("is never captured by any piece, pawns and en passant included", () => {
    // White diplomat on d4 attacked by a black rook (d8), bishop (a7), knight (c6) and pawn (e5).
    const state = engine.fromFen("3rk3/b7/2n5/4p3/3K4/8/8/7P b - - 0 1");
    const captures = engine.legalMoves(state).filter((move) => move.to.row === 4 && move.to.col === 3);
    expect(captures).toHaveLength(0);
  });

  it("is not captured by a promoting pawn", () => {
    // Black diplomat on d8, white pawn on e7: exd8 is impossible, e8 is still a promotion square.
    const state = engine.fromFen("3k4/4P3/8/8/8/8/p7/4K3 w - - 0 1");
    expect(ids(state).some((id) => id.startsWith("e7d8"))).toBe(false);
    expect(ids(state)).toContain("e7e8q");
  });

  it("blocks sliding pieces of both colours", () => {
    // White rook a4, white diplomat d4, black rook h4. Neither rook passes the diplomat.
    const state = engine.fromFen("4k3/p7/8/8/R2K3r/8/8/7P w - - 0 1");
    expect(fromSquare(state, "a4")).not.toContain("a4e4");
    expect(fromSquare(state, "a4")).toContain("a4c4");
    const black = engine.fromFen("4k3/p7/8/8/R2K3r/8/8/7P b - - 0 1");
    expect(ids(black)).not.toContain("h4a4");
    expect(ids(black)).not.toContain("h4c4");
    expect(ids(black)).toContain("h4e4");
  });

  it("has no check: pieces are never pinned and the diplomat may stand on attacked squares", () => {
    // The white bishop on e2 would be pinned by the rook on e8 in normal chess.
    const state = engine.fromFen("4r3/p7/8/8/8/8/4B3/k3K2P w - - 0 1");
    expect(fromSquare(state, "e2").length).toBeGreaterThan(0);
    expect(state.status).toMatchObject({ phase: "playing", check: false });
    // d1 is attacked by the black rook on d8.
    const attacked = engine.fromFen("3r4/p7/8/8/8/8/8/k3K2P w - - 0 1");
    expect(fromSquare(attacked, "e1")).toContain("e1d1");
  });

  it("never castles", () => {
    const state = engine.fromFen("r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1");
    expect(engine.legalMoves(state).some((move) => move.castle)).toBe(false);
  });

  it("a fully boxed-in diplomat with no other moves is a stalemate draw", () => {
    // White diplomat a1, boxed in by its own blocked pawn (a2), the black diplomat (b2) and a black
    // bishop (b1) that it cannot capture.
    const state = engine.fromFen("8/8/8/8/8/p7/Pk6/Kb6 w - - 0 1");
    expect(ids(state)).toEqual([]);
    expect(state.status).toMatchObject({ phase: "draw", reason: "stalemate" });
  });
});

describe("win condition", () => {
  it("wins when the diplomat arrives beside its own queen on the enemy back rank", () => {
    const state = engine.fromFen("Q5k1/8/1K6/8/8/8/p7/8 w - - 0 1");
    const after = engine.apply(state, "b6b7");
    expect(after.status.phase).toBe("playing");
    const won = engine.apply(engine.apply(after, "g8f8"), "b7b8");
    expect(won.status).toMatchObject({ phase: "won", winner: "white", reason: "diplomacy" });
  });

  it("wins when a queen arrives beside a diplomat already on the back rank (right side)", () => {
    const state = engine.fromFen("1K4k1/8/8/8/8/8/p1Q5/8 w - - 0 1");
    expect(state.status.phase).toBe("playing");
    const won = engine.apply(state, "c2c8");
    expect(won.status).toMatchObject({ phase: "won", winner: "white" });
  });

  it("works for Black on rank 1 with a promoted queen", () => {
    // Black diplomat on b1, black pawn a2 promotes to a1 beside it.
    const state = engine.fromFen("6K1/7P/8/8/8/8/p7/1k6 b - - 0 1");
    const won = engine.apply(state, "a2a1q");
    expect(won.status).toMatchObject({ phase: "won", winner: "black", reason: "diplomacy" });
  });

  it("underpromotion does not win", () => {
    const state = engine.fromFen("6K1/7P/8/8/8/8/p7/1k6 b - - 0 1");
    expect(engine.apply(state, "a2a1r").status.phase).toBe("playing");
  });

  it("an enemy queen beside your diplomat does not count", () => {
    const state = engine.fromFen("1K4k1/8/8/8/8/8/p1q5/7P b - - 0 1");
    const after = engine.apply(state, "c2c8");
    expect(after.status.phase).toBe("playing");
  });

  it("a diagonal or in-front queen does not count", () => {
    const diagonal = engine.fromFen("1K4k1/8/Q7/8/8/8/p7/8 w - - 0 1");
    expect(engine.apply(diagonal, "a6a7").status.phase).toBe("playing");
    const front = engine.fromFen("1K4k1/8/1Q6/8/8/8/p7/8 w - - 0 1");
    expect(engine.apply(front, "b6b7").status.phase).toBe("playing");
  });

  it("the diplomat on its own back rank does not win", () => {
    const state = engine.fromFen("6k1/8/8/8/8/8/p7/Q1K5 w - - 0 1");
    expect(engine.apply(state, "c1b1").status.phase).toBe("playing");
  });

  it("a diplomat may leave the back rank without a queen", () => {
    const state = engine.fromFen("1K4k1/8/8/8/8/8/p7/7Q w - - 0 1");
    expect(fromSquare(state, "b8")).toContain("b8b7");
  });
});

describe("draws", () => {
  it("diplomats alone is a draw", () => {
    expect(engine.fromFen("4k3/8/8/8/8/8/8/4K3 w - - 0 1").status).toMatchObject({ phase: "draw", reason: "no-way-to-win" });
  });

  it("no queens or pawns on either side is a draw even with other pieces", () => {
    expect(engine.fromFen("r3k3/8/8/8/8/8/8/R2NK3 w - - 0 1").status).toMatchObject({ phase: "draw", reason: "no-way-to-win" });
  });

  it("the game goes on while one side can still win", () => {
    const oneSided = engine.fromFen("r3k3/8/8/8/8/8/P7/4K3 w - - 0 1");
    expect(oneSided.status.phase).toBe("playing");
  });

  it("capturing the last queen-maker ends the game as a draw", () => {
    // White rook takes Black's last pawn; White has no queen or pawn either.
    const state = engine.fromFen("4k3/8/8/8/8/8/p7/R3K3 w - - 0 1");
    expect(engine.apply(state, "a1a2").status).toMatchObject({ phase: "draw", reason: "no-way-to-win" });
  });

  it("strict rules draw as soon as one side can no longer win", () => {
    expect(strictEngine.fromFen("r3k3/8/8/8/8/8/P7/4K3 w - - 0 1").status).toMatchObject({ phase: "draw", reason: "no-way-to-win" });
    expect(strictEngine.fromFen("r3k3/7p/8/8/8/8/P7/4K3 w - - 0 1").status.phase).toBe("playing");
  });

  it("threefold repetition is a draw", () => {
    let state = engine.fromFen("4k3/p7/8/8/8/8/P7/4K3 w - - 0 1");
    for (const id of ["e1d1", "e8d8", "d1e1", "d8e8", "e1d1", "e8d8", "d1e1", "d8e8"]) state = engine.apply(state, id);
    expect(state.status).toMatchObject({ phase: "draw", reason: "threefold-repetition" });
  });

  it("the fifty-move rule is a draw", () => {
    const state = engine.fromFen("4k3/p7/8/8/8/8/P7/4K3 w - - 99 80");
    expect(engine.apply(state, "e1d1").status).toMatchObject({ phase: "draw", reason: "fifty-move" });
  });
});

describe("notation", () => {
  it("writes the diplomat as D", () => {
    const state = engine.fromFen("4k3/p7/8/8/8/8/P7/4K3 w - - 0 1");
    const after = engine.apply(state, "e1d2");
    expect(after.moveLog.at(-1)?.notation).toBe("Dd2");
  });
});

describe("bot", () => {
  it("takes an immediate win", () => {
    const state = engine.fromFen("Q5k1/1K6/8/8/8/8/p6p/8 w - - 0 1");
    expect(chooseBotMove(engine, state, "hard", { random: seeded(3), timeLimitMs: 400 })).toBe("b7b8");
  });

  it("blocks the opponent's winning square", () => {
    // White's diplomat is on b8 and Qa1-a8 would win. Black must block the a-file or cover a8.
    // White wins by force a move later anyway, so a deeper search sees every move as lost: cap the
    // depth at 2 to test that the bot spots the one-move threat.
    const state = engine.fromFen("1K5k/7r/8/8/8/8/6pp/Q7 b - - 0 1");
    const id = chooseBotMove(engine, state, "hard", { random: seeded(5), timeLimitMs: 5000, maxDepth: 2 })!;
    const after = engine.apply(state, id);
    const wins = engine.legalMoves(after).filter((move) => engine.apply(after, move.id).status.phase === "won");
    expect(wins).toHaveLength(0);
  });

  it("plays whole bot-vs-bot games with legal moves and plain-JSON state", () => {
    const random = seeded(11);
    let state: GameState = engine.createInitialState();
    for (let ply = 0; ply < 160 && state.status.phase === "playing"; ply += 1) {
      const id = chooseBotMove(engine, state, ply % 2 ? "easy" : "medium", { random, timeLimitMs: 30 });
      expect(id).not.toBeNull();
      expect(ids(state)).toContain(id);
      state = engine.apply(state, id!);
    }
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  }, 60000);
});
