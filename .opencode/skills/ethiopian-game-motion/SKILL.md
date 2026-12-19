---
name: ethiopian-game-motion
description: Implement or independently verify visible motion for accepted plays, including board moves, sowing, captures, player and ball movement, and reduced-motion feedback.
---

# Visible gameplay motion

- Start from the rule engine's accepted action, event sequence, or simulation positions. Translate that information into a visual transition. Keep game rules, scoring, and turn progression independent of whether a browser animation finishes.
- Show where the action starts, how it travels, and where it lands. Slide pieces between actual squares, show seeds entering the correct pits in sowing order, and show players or the ball moving across the field. For captures, promotions, goals, and similar outcomes, add a distinct arrival or result cue. A hover effect or a destination flash alone cannot demonstrate travel.
- For discrete moves, start immediately and tune the main travel phase around 220–420 ms. Adjust using the actual board and travel distance. Use brief sequential beats for sowing and compress long sequences to keep turns responsive. For continuous movement, use the game's frame loop or interpolation and stop at the authoritative position.
- Keep moving elements mounted or use a presentation overlay. Prefer CSS transforms, the Web Animations API, or the existing SVG or canvas rendering loop. Keep motion aligned to the board across layouts and preserve the focus position of interactive controls.
- Handle rapid input according to the game's rules. Queue, reject, or retarget visual work as needed, with one presentation for each accepted action. Cancel outdated effects on restart, undo, game or variant changes, and unmount. Ensure late callbacks cannot update an obsolete board.
- Respect `prefers-reduced-motion`. Replace travel and elaborate effects with immediate positions and clear static origin, destination, or outcome cues. Preserve the score, turn, and accessible action announcement in both modes.

Use Playwright on a representative real action. In normal motion, inspect the starting position, a frame in transit, and the settled position or ordered destinations. Control browser animation progress where supported, sample frames, or inspect a trace or recording when the game uses a simulation. Verify the result and turn as well as the animation. Exercise reduced motion, rapid input, and a restart during motion when applicable. Record what was actually visible in the browser.
