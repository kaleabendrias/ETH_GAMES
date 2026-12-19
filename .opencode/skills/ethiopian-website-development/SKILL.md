---
name: ethiopian-website-development
description: Build or review the Ethiopian Traditional Games React and Vite website, including navigation, routes, catalog, research pages, and shared components.
---

# Website development

- Find the relevant route in `src/App.tsx` and inspect `src/components/AppShell.tsx`, shared components, and `src/styles/global.css`. Reuse the shell, CSS layers and tokens, and existing component states. Keep route data in the relevant catalog, research, or registry module.
- Give each page a clear purpose and primary next action. Use a responsive grid for browsing and readable line lengths for research. Keep headings, navigation, evidence labels, and source links useful. Use imagery only when it adds context, and verify its attribution and cultural details.
- Use native buttons for actions and links for destinations. Preserve focus on route changes and menu dismissal, semantic landmarks, visible keyboard focus, and meaningful status text. Handle reachable empty, error, pending, and blocked states using the existing components and evidence metadata.
- Keep route and component props strictly typed. Extend the existing components and CSS before adding a dependency. Scope component-specific styling so it cannot change unrelated pages and games.
- Use any applicable gameplay skills from AGENTS.md when website changes touch the play area or its input and feedback.

Verify the changed route in Playwright through its normal navigation and by opening its URL directly. Check a narrow phone and desktop viewport, keyboard navigation, layout overflow, and browser console errors. Exercise relevant alternate states, then run the applicable npm checks in AGENTS.md.
