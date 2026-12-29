<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep site colours in semantic CSS tokens, including Three.js material colours, so the showroom and page share one theme.
- Lazy-load the home-page 3D showcase behind a client-only boundary; keep the business content server-rendered for discoverability and fast first paint.
- Primary navigation links to separate page routes (multi-page site); pages reuse shared section components (contact, gallery, calculator).
- Keep the gallery in a shared section component with local image data and an accessible dialog viewer; generated inspiration must not be represented as completed client work.
- Prebundle React and lazy gallery/showroom dependencies together in Vite to prevent late dependency optimization from changing React identity during preview updates.
