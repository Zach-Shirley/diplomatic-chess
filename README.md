# Diplomatic Chess

Chess where the king becomes a diplomat that can't capture or be captured. You win by walking your diplomat onto the enemy back rank with one of your own queens directly beside it.

**Live:** https://diplomatic-chess.vercel.app

**Mirror:** https://zach-shirley.github.io/diplomatic-chess/ (GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main`)

**Status:** v1.1 (2026-12-03): full rules, a bot at three strengths that understands the race and defends against it, pass-and-play, phone layout and offline install.

![White's Diplomat one step from the goal, its queen waiting on f8: the warning tells Black to stop it](docs/screenshots/threat.jpg)

## How to play (in 30 seconds)

1. **Your king is now a Diplomat** (the piece with the handshake badge). It steps one square in any direction, only onto empty squares. Nothing can capture it, and it can't capture anything.
2. **Walk it to the far side**, onto your opponent's back rank.
3. **Get one of your queens right next to it**, on the square to its left or right. The moment both are true, you win.
4. **Stop your opponent doing the same.** Capture their queens and pawns, or block the squares beside their Diplomat. When the board pulses red and the warning appears, they can win next move.

There's no check or checkmate. If neither side has a queen or pawn left, the game is a draw.

## What it is

- **The Diplomat:** the king moves one square in any direction but only onto empty squares. It never captures and can never be captured, not even by en passant or a promoting pawn. It still blocks rooks, bishops and queens of both colours. A handshake badge marks it on the board.
- **The win:** your Diplomat on your opponent's back rank (rank 8 for White, rank 1 for Black) with one of your own queens on the square directly to its left or right. It wins the moment both are true, in either order. Promoted queens count.
- **No check, no mate, no pins, no castling.** Every other piece moves and captures as in normal chess.
- **Draws:** when neither side has a queen or a pawn left (so neither can ever win), when the player to move has no legal move, by threefold repetition, or by the fifty-move rule. A side that can no longer win plays on to stop the other.
- **Play modes:** vs bot (Easy, Medium, Hard) as either colour, or pass-and-play. The side panel shows each player's progress ("2 ranks to go; needs a queen beside it", "can't win"), and the squares beside an arrived Diplomat are outlined.
- **Juice:** when a move sets up a win for next turn, the square that would win pulses red, a warning appears ("White can win next move. Black, stop it!") and a warning chime plays. A Diplomat stepping onto the enemy back rank rings a two-note bell. The winning Diplomat and queen glow and bob once the game is won. Animations respect reduced-motion settings.
- Installable, works offline, saves the game in progress.

## Controls

Pick **Play a Bot** or **Pass & Play**. Tap a piece to see its moves, tap a highlighted square to move. It's the same on a phone (tap) and a computer (click). **How to play** on the home screen and **Rules** in the game open the rules card.

<p align="center"><img src="docs/screenshots/mobile-threat.jpg" alt="The game on a phone" width="300"></p>

## Rule decisions

The video that presents the variant leaves some details open. This app follows these choices:

| Question | Choice |
|---|---|
| "If either player cannot get a queen... stalemate" vs. "they need to prevent their opponent" | Draw only when **both** players have no queen and no pawn; a one-sided dead player plays on to defend. Strict draws (a draw as soon as either side is dead) is a home-screen house rule. |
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

Copied from the [Foundry chess starter](https://github.com/Zach-Shirley/chess-starter). All the variant's rules live in one file, `src/variant/diplomatic.ts`, written against the starter's Variant API: `royal: null` turns off check, `pieceMoves` limits the king to empty squares without castling, `canCapture` makes it untouchable (so it still blocks lines), `outcome` adds the win and the no-way-to-win draw before the standard stalemate, repetition and fifty-move rules, and `evaluate` teaches the bot the race: diplomat distance to the back rank, nearest queen to the goal squares, advanced pawns when the queen is gone, and win-in-one threats for both sides, minus the same for the opponent. Threats come from `winningThreats`, a geometry-only check (no move generation) that the bot can afford at every leaf of its search. Queens are valued a little higher (1000) and pawns too (110), because they are the pieces that win. The same threat check drives the red warning and its sound in `src/variant/ui.tsx`. `src/variant/ui.tsx` adds the badge, goal-square outline and status panel.

## Verification

- **Automated (`npm test`, 150 tests):**
  - Diplomatic Chess (`tests/diplomatic.test.ts`, 35 tests):
    - **Movement:** the Diplomat steps in all 8 directions and can't capture friend or foe. It is never captured (by a rook, bishop, knight, pawn or promoting pawn), and it blocks sliders of both colours. There are no pins and no castling, and a boxed-in Diplomat is a stalemate draw.
    - **Wins:** on Diplomat arrival and on queen arrival, on the left and right, and for Black with a promoted queen. Underpromotion, enemy queens, diagonal and in-front queens, and the player's own back rank don't win.
    - **Draws:** Diplomats only, no queens or pawns, the strict rule, threefold repetition and the fifty-move rule. The Diplomat is written as `D` in the notation.
    - **Threat finder:** hand-made cases cover a sliding queen, a blocked path, captures (never onto a Diplomat), straight and capturing promotions, and the Diplomat stepping up. A cross-check against brute-force move generation runs over every position of six games.
    - **Bot:** it takes a one-move win, stops the opponent's one-move win, never loses to a greedy back-rank rush at Medium, and plays legal bot-vs-bot games.
  - The starter's perft, rules and bot suites still pass (they test the standard engine the variant builds on).
  - Bot strength checks (development runs, not in the suite):
    - Hard beat Easy in 4 of 4 seeded games.
    - The v1.1 evaluation against v1.0, over 12 games at Medium and Hard: 5 wins, 2 losses, 5 draws.
    - Against a greedy rusher that always pushes its Diplomat and queen at the goal, v1.1 won 8 of 8 games at Hard and Medium. v1.0 lost one of them.
- **Browser:**
  - `node scripts/readme-shots.mjs` plays an 11-move Pass & Play win through the UI twice. The first run clicks at 1280×800. The second taps on an emulated iPhone 13 with touch input. Both runs check the win-next-move warning and the threat square, the "White wins!" dialog and the victory glow on exactly the winning pair, with no console errors. The README screenshots come from that run.
  - v1.0: `npm run e2e -- https://diplomatic-chess.vercel.app` played a full 64-ply game through the UI against the Hard bot to the game-over dialog, with no console errors (the bot won).
  - v1.0: an AI browser tester (Claude Sonnet) checked the rules card, Diplomat movement, capture, check and castling rules. It won a Pass & Play game by diplomacy and played 24 moves against the Easy bot. Its findings are handled:
    - The stale status line after a win and the goal outline on enemy pieces are fixed.
    - A victory-glow bug on an enemy queen, found in the v1.1 run, is fixed.
    - The piece art overlapping the square above (including over the board edge on rank 8) is deliberate in the starter's art ("like a real set").
    - **Play a Bot** defaulting to Medium and **Continue** resuming a saved game are intended.
- **Not tested:** real phones and tablets (only emulated), sound on real speakers, installing the app on iOS.

- **Polish pass 2 (2026-12-04): move list, undo, rules, sound and animation.**
  - Earlier moves in the move list are buttons that go back to that position (against a bot, to the start of your turn).
  - Undo and going back now feed a **Redo** button. Ctrl+Z undoes, Ctrl+Y or Ctrl+Shift+Z redoes, and `?` opens the rules.
  - The rules open automatically the first time a device starts a game.
  - New sounds for a game starting and for undo. A ring bursts from the square of a capture, the newest move pops into the list, and moves within one turn are spaced apart.
  - `src/ui/timeline.ts` holds the undo/redo/go-back logic as pure functions, with 6 tests in `tests/timeline.test.ts`.
  - A headless browser check of the built app passed with no console errors. It covered the first-game rules overlay (shown once only), Ctrl+Z, Ctrl+Y, the Redo button, clicking an earlier move, `?`, and Undo/Redo against the bot.
  - AI play-testers (Claude Haiku, one per game, on local builds of this code) passed every game, with no functional bugs:
    - the rules overlay shows once only;
    - clicking a move jumps back, and Redo returns;
    - Ctrl+Z, Ctrl+Y and the buttons work, and a new move clears Redo;
    - Undo against the Medium bot returns to your turn;
    - all five footer buttons fit on a phone;
    - the capture burst was confirmed only through the page's code: screenshots came too late to see it.
  - Fixes from that run:
    - each move button now has its own label for screen readers ("Go back to after e4");
    - the key handler ignores key events that don't come from an element;
    - Shift+/ also opens the rules.

## Timed games (clock pass)

- **Chess clocks.** Pick a clock on the home screen: Off, 3+2, 5+3 or 10+5 (minutes each, plus seconds added per turn). The choice is remembered on this device and used for new Pass & Play and bot games.
- Each player bar shows its side's time. The clock of the side to move runs from the first move, and finishing a turn adds the increment. It pauses while the rules, a dialog or the promotion picker is open. Under 20 seconds it turns red, and under 10 it shows tenths.
- Running out of time loses the game. Undo, Redo and going back to a move are locked after a timeout. Undo during a game does not refund time.
- A reload or closing the tab mid-game keeps both clocks.
- Verified by a headless check of the built app (picker, increment, reload, flag, Off) and `tests/clock.test.ts`.

## Hints, records and move export

- **Hint** (lightbulb in the game panel, or the H key): the hard bot's pick for your position. The status box names the move, the piece is outlined and selected, and its target square pulses, so one click plays it. The hint disappears as soon as the position changes. When the best step is a button (such as a roll), the hint names the button and never reveals a random result.
- **Record against the bots:** the Play a Bot dialog shows your wins, draws and losses against the chosen level, with a Reset. A finished bot game counts once, and the game-over dialog shows the updated record and how many hints you used.
- **Copy moves** (clipboard button in the game panel, or in the game-over dialog): copies the game as PGN-style text with a header (players, date, time control, result) and numbered moves.
- Verified by a headless check of the built app (hint, copy, record, game-over note), `tests/extras.test.ts` and a Haiku play-test.
- Play-test results: two Haiku testers played all five games with hints, copying, records, clocks, undo and Pass & Play. Fixed after their run: a bot game resigned before any move now counts toward the record; pressing H again on the same position no longer counts another hint; the hint stays shut while a dialog is open; the side panel no longer says "won by diplomacy" after a resignation. A report of the clock running on the wrong side in Dice Chess did not reproduce (40 headless samples through rolls and bot turns).

## House rules

Two optional rules sit on the home screen and apply to new games: **Strict draws** (drawn as soon as either side has no queen and no pawn) and **Castling** (normal castling, with no check tests since there is no check). The choice is stored on the device, copied into the game when it starts, and shown in the side panel, so a saved game keeps its rules.

## Known limitations

- The no-way-to-win draw checks material only (no queen and no pawn), not whether a queen could actually reach the Diplomat; positional deadlocks end through stalemate, repetition or the fifty-move rule.
- No online multiplayer. Copied moves use this game's own notation, so standard chess apps may not import them. A timeout always wins for the other side, even when they could not checkmate.
- The bot is a compact JavaScript search; it understands the race and blocks one-move wins, but it is not a deep planner. Easy is deliberately noisy and rarely advances its Diplomat early; Medium and Hard race and defend.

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
