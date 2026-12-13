# Edward Shturman's personal site

- Use Node.js 24 (see `.node-version`) and the pnpm version pinned in `package.json`. Install dependencies with `pnpm install --frozen-lockfile`.
- Start the Next.js App Router site with `pnpm dev`.
- Routes live in `app/`, shared components in `components/`, and static assets in `public/`. Follow the existing CSS Modules and TypeScript conventions.
- `app/[...slug]/page.tsx` renders `app/**/*.md` as MDX. For example, `app/people.md` serves `/people`. Preserve frontmatter, publication status, and embedded components when editing prose.
- Check formatting with `pnpm pretty` and lint with `pnpm lint`. For changes affecting routing or rendering, run `pnpm build`, which also runs lint.
- Omit AI attribution from commit messages, including generated-by lines and AI co-author trailers.
