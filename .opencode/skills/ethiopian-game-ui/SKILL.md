---
name: ethiopian-game-ui
description: Design or review modern, responsive playable interfaces for Ethiopian Traditional Games, including boards, fields, controls, turn indicators, and results.
---

# Playable game interfaces

- Read the game's research dossier and inspect its entry in `src/games/`. Use the documented equipment, layout, marks, and player labels where available. Treat styling choices and interaction cues as digital presentation and keep regional variants and source links visible.
- Build around the board or field. Bring the main action and short turn or objective status into view early. Keep remaining rules and sources easy to reach through the game shell.
- Start from `GameShell`, `StatusBar`, `Scoreboard`, `ResultPanel`, and the CSS tokens in `src/styles/global.css` where they fit. Use spacing, type hierarchy, and distinct surfaces to guide attention. Give the board a strong visual identity grounded in the game. Add text, badges, and decoration only when they clarify play or cultural context.
- Make active player, selectable pieces, legal targets, recent action, disabled inputs, and results distinct where the game uses them. Combine color with shape, outlines, icons, or text. Keep the board legible while selected, focused, moving, and paused.
- Give boards a stable footprint. At narrow widths, arrange secondary panels below the play area, keep touch controls clear of the board, and check target spacing. Preserve keyboard controls and visible focus. For dense boards, verify that an equivalent input works without precision tapping.
- If gameplay actions move pieces, seeds, balls, or players, load `ethiopian-game-motion`. Use readable static change cues in reduced-motion mode.

Review the live screen in Playwright at a narrow phone and a desktop viewport, such as 390 × 844 and 1440 × 900. Play a real turn, then check scoring or a result, restart, and rules access. Inspect the screen for clipping, overlap, legibility, and layout shifts. Verify keyboard focus and a touch interaction where supported.
