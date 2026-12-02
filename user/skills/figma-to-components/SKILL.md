---
name: figma-to-components
description: Build a token set and component library from Figma designs when a project has no UI kit. Use whenever the input includes Figma files, frames or links and no UI kit is named.
---

# Figma → tokens → components → pages

Work in this order. Don't build pages before the components they need exist.

1. **Tokens first.** Read Figma variables and styles (color, type, spacing, radius, shadow,
   breakpoints). Write them to the project's single token source. Name them after Figma's names.
2. **Audit before building.** List values used in the designs that aren't tokens, detached
   instances and near-duplicate components. Show me the list and ask how to resolve them.
   Don't invent tokens silently.
3. **Components.** Mirror Figma components: same names, Figma variants and properties become
   props. Components read tokens only.
4. **Pages.** Compose pages from components only. If a page needs something no component covers,
   add a component or variant first.
5. **Check fidelity.** Compare the result with the Figma frames at mobile and desktop widths.
   List every deviation and why (accessibility, responsiveness, technical limits).

If Figma can't be read directly (no Figma MCP connection, only screenshots), say so before
starting: token values from screenshots are guesses and need my confirmation.
