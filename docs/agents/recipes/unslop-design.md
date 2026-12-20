# Recipe: unslop the design

**Read first:** `docs/agents/reference/layers.md` · `docs/agents/reference/conventions.md`.

**When:** a page "looks AI-made": generic, template-like, no point of view. Run on every showcase page before delivery.
**Files:** `src/app/[locale]/` (pages, layouts), `src/app/globals.css` (tokens, fonts); components in the feature, or `src/components/` if generic.

1. **Remove the eyebrow:** no small label above headings.
2. **Cut the superfluous:** if nobody would miss it, it goes.
3. **Real font:** not the default; `next/font` (self-hosted, CSP-compatible), wired to `--font-sans` / `--font-heading` in `src/app/globals.css`.
4. **Fix text sizes:** three for the whole site, four max, as tokens.
5. **Use the image:** a good photo becomes the full background (`next/image` + `fill`), not a thumbnail.
6. **Open up the layout:** add space, let it breathe.
7. **Real header:** a logo and a few links, nothing more.
8. **Preloader:** the first second counts. CSS only, short, never blocking.
9. **Reveal the text:** bring it in rather than just placing it (CSS or an existing dependency).
10. **Changing background:** a control that toggles the background, something to click.
11. **Mobile:** where most people see it; test at 375 px.

**Check:** `bun check`, then the real page at 375 px and on desktop.

**Pitfalls:**

- Animations (8, 9, 10): respect `prefers-reduced-motion`.
- Fonts and images self-hosted (CSP): `next/font`, files in `public/`.
- Background control (10): a `<button>` with an accessible label, not a clickable `div`.
