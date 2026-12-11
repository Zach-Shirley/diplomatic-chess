// House rules: strict draws and castling, stored in the game state's extra.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEngine } from "../src/engine";
import { createDiplomaticChess, houseRulesOf } from "../src/variant/diplomatic";

const castleFen = "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1";

afterEach(() => vi.unstubAllGlobals());

function store(values: Record<string, string>) {
  vi.stubGlobal("localStorage", { getItem: (k: string) => values[k] ?? null, setItem: (k: string, v: string) => void (values[k] = v) });
}

describe("castling house rule", () => {
  it("is off by default: no castling rights, no castle moves", () => {
    const engine = createEngine(createDiplomaticChess());
    const state = engine.createInitialState();
    expect(houseRulesOf(state)).toEqual({ strict: false, castling: false });
    expect(state.castling.white.kingSide).toBe(false);
    const moves = engine.legalMoves(engine.fromFen(castleFen));
    expect(moves.some((m) => m.castle)).toBe(false);
  });

  it("allows castling both ways when on, and the game keeps it", () => {
    const engine = createEngine(createDiplomaticChess({ castling: true }));
    const state = engine.createInitialState();
    expect(houseRulesOf(state).castling).toBe(true);
    const moves = engine.legalMoves(engine.fromFen(castleFen));
    expect(moves.filter((m) => m.castle).map((m) => m.castle).sort()).toEqual(["king", "queen"]);
    const after = engine.apply(engine.fromFen(castleFen), moves.find((m) => m.castle === "king")!.id);
    expect(after.board[7][6]?.kind).toBe("king");
    expect(after.board[7][5]?.kind).toBe("rook");
    expect(houseRulesOf(after).castling).toBe(true);
  });

  it("is read from the home-screen preference for new games", () => {
    store({ "diplomatic-chess:castling": "1" });
    const state = createEngine(createDiplomaticChess()).createInitialState();
    expect(houseRulesOf(state).castling).toBe(true);
    expect(state.castling.black.queenSide).toBe(true);
  });
});

describe("strict draw house rule", () => {
  // White has only a diplomat; Black still has a queen.
  const oneSided = "4k3/8/8/8/8/8/q7/4K3 w - - 0 1";

  it("off: a one-sided dead player plays on", () => {
    const engine = createEngine(createDiplomaticChess());
    expect(engine.fromFen(oneSided).status.phase).toBe("playing");
    const state = engine.apply(engine.fromFen(oneSided), engine.legalMoves(engine.fromFen(oneSided))[0].id);
    expect(state.status.phase).toBe("playing");
  });

  it("on: the game is drawn as soon as either side is dead", () => {
    const engine = createEngine(createDiplomaticChess({ strict: true }));
    const start = engine.fromFen(oneSided);
    expect(houseRulesOf(start).strict).toBe(true);
    // Already drawn as loaded: White has neither a queen nor a pawn.
    expect(start.status).toMatchObject({ phase: "draw", reason: "no-way-to-win" });
  });

  it("is read from the home-screen preference for new games", () => {
    store({ "diplomatic-chess:strict": "1" });
    expect(houseRulesOf(createEngine(createDiplomaticChess()).createInitialState()).strict).toBe(true);
  });
});

