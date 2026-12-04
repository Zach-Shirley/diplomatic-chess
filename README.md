# Diplomatic Chess

Chess where the king becomes a diplomat that can't capture or be captured. You win by walking your diplomat onto the enemy back rank with one of your own queens directly beside it.

**Live:** https://diplomatic-chess.vercel.app

**Status:** Playable v1.0 (2026-12-03): full rules, a bot at three strengths, pass-and-play and offline install.

## What it is

- **The Diplomat:** the king moves one square in any direction but only onto empty squares. It never captures and can never be captured, not even by en passant or a promoting pawn. It still blocks rooks, bishops and queens of both colours. A handshake badge marks it on the board.
- **The win:** your Diplomat on your opponent's back rank (rank 8 for White, rank 1 for Black) with one of your own queens on the square directly to its left or right. It wins the moment both are true, in either order. Promoted queens count.
- **No check, no mate, no pins, no castling.** Every other piece moves and captures as in normal chess.
- **Draws:** when neither side has a queen or a pawn left (so neither can ever win), when the player to move has no legal move, by threefold repetition, or by the fifty-move rule. A side that can no longer win plays on to stop the other.
- **Play modes:** vs bot (Easy, Medium, Hard) as either colour, or pass-and-play. The side panel shows each player's progress ("needs a queen beside it", "cannot win"), and the squares beside an arrived Diplomat are outlined.
- Installable, works offline, saves the game in progress.

## How to play

Pick **Play a Bot** or **Pass & Play**. Tap a piece to see its moves, tap a highlighted square to move. **How to play** on the home screen and in the game has the rules card.

## Rule decisions

The video that presents the variant leaves some details open. This app follows these choices:

| Question | Choice |
|---|---|
| "If either player cannot get a queen... stalemate" vs. "they need to prevent their opponent" | Draw only when **both** players have no queen and no pawn; a one-sided dead player plays on to defend. A strict mode (a draw as soon as either side is dead) exists in code (`createDiplomaticChess({ strict: true })`) but is not in the UI yet. |
| Immediate win or must it survive a reply? | Immediate. |
| Which squares count as "beside"? | Same rank, one file left or right. Diagonal or in-front queens do not count; enemy queens do not count. |
| Can the Diplomat step onto attacked squares? | Yes, any empty adjacent square (nothing can capture it). |
| Castling | Off. |
| Promotion | Queen, rook, bishop or knight; any number of queens. |
| Setup | Standard chess position, White first. |

## Run it locally

```powershell
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # rules, perft, bot and Diplomatic Chess tests
npm run build      # type-check and build to dist/ (with the offline service worker)
```

Build for a sub-path (what the Foundry Arcade does): `npx vite build --base=/play/diplomatic-chess/`.

## How it works

Copied from the [Foundry chess starter](https://github.com/Zach-Shirley/chess-starter). All the variant's rules live in one file, `src/variant/diplomatic.ts`, written against the starter's Variant API: `royal: null` turns off check, `pieceMoves` limits the king to empty squares without castling, `canCapture` makes it untouchable (so it still blocks lines), `outcome` adds the win and the no-way-to-win draw before the standard stalemate, repetition and fifty-move rules, and `evaluate` teaches the bot the race (diplomat distance to the back rank, nearest queen to the goal squares, advanced pawns when the queen is gone, minus the same for the opponent). `src/variant/ui.tsx` adds the badge, goal-square outline and status panel.

## Verification

- **Automated (`npm test`, 132 tests):**
  - Diplomatic Chess (`tests/diplomatic.test.ts`, 28 tests): diplomat steps in all 8 directions, cannot capture friend or foe, is never captured (rook, bishop, knight, pawn, promoting pawn), blocks sliders of both colours, no pins, no castling, a boxed-in diplomat is a stalemate draw; wins on diplomat arrival and on queen arrival, left and right, for Black with a promoted queen; underpromotion, enemy queens, diagonal and in-front queens and the own back rank do not win; draws for diplomats only, no queens or pawns, the strict rule, threefold repetition and the fifty-move rule; `D` notation; the bot takes a one-move win, stops the opponent's one-move win, and plays legal bot-vs-bot games.
  - The starter's perft, rules and bot suites still pass (they test the standard engine the variant builds on).
  - Bot strength check (run during development): Hard beat Easy in 4 of 4 seeded games, all by diplomacy, in 70 to 91 plies.
- **Browser (live site):**
  - `npm run e2e -- https://diplomatic-chess.vercel.app` played a full 64-ply game through the UI against the Hard bot to the game-over dialog with no console errors (the bot won).
  - An AI browser tester (Claude Sonnet) checked the rules card and credit, that the Diplomat only targets empty squares, that pieces attacking an enemy Diplomat get no capture target, that there is no check and no castling, and won a Pass & Play game by marching the white Diplomat to e8 beside a queen on f8 ("White wins!"). It also played 24 moves against the Easy bot, including undo. No console errors. It found two small UI issues (the status line stayed stale after a win, and the goal outline showed on an enemy-occupied square), both fixed.
- **Not tested:** real phones and tablets, sound, installing the app on iOS.

## Known limitations

- The strict draw rule and optional castling from the rules analysis are not exposed in the UI.
- The no-way-to-win draw checks material only (no queen and no pawn), not whether a queen could actually reach the Diplomat; positional deadlocks end through stalemate, repetition or the fifty-move rule.
- No online multiplayer, clocks or PGN export.
- The bot is a compact JavaScript search; it understands the race and blocks one-move wins, but it is not a deep planner. Easy rarely advances its Diplomat early.

## Story

Zach saw Diplomatic Chess in a short video and had the rules written up as a spec in his vault, resolving the gaps the video leaves. It is one of a family of chess variants for the Foundry Arcade, each copied from a shared chess starter. Built in one session on 2026-12-03.

## AI assistance and Zach's role

Built by Claude (Anthropic) coding agents in Zach's Foundry workflow. Zach picked the variant and set the requirements and publication standard; the rules spec was drafted with AI from the video and its recommendations were adopted. The agent wrote the variant, tests and docs, and an AI browser tester (Claude Sonnet) played the live build.

## Attribution

- **Diplomatic Chess** was developed by **Samuel Carey & Derrick Fernandez** (credited on screen in the short video that presents the variant). This app is an independent implementation of their rules, built from that video; it is not affiliated with them.
- Piece, board and home-screen art are original renders from this repo's three.js studio (`art/`).
- Fonts: Inter and Unbounded (SIL Open Font License), bundled via Fontsource.
- Icons: Lucide (ISC License).
- Bot evaluation tables: Tomasz Michniewski's "Simplified Evaluation Function" (Chess Programming Wiki).
- Perft reference counts: Chess Programming Wiki, "Perft Results".

## License

None. All rights reserved; source is public to read.
