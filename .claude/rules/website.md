---
paths:
  - "src/**"
  - "public/**"
  - "site.config.js"
---

# Work on the website

- Read `docs/design.md` before you change anything visible. Look at the result in both languages, on 390 × 844 and 1280 × 800.
- Addresses come from `src/site/routes.ts` (`hrefOf`, `urlOf`). Never write an address by hand. A changed address of a live page needs a line in `public/_redirects` (301).
- The website must not appear in search engines: `noindex,nofollow` everywhere, no sitemap, no announcements. The owner decided this.
- Every kind of page has its own route file in `src/pages/` and its own style sheet. Do not merge them.
- Scripts are external modules (`<script>` in Astro is fine, `is:inline` is not, except with `src`). The security policy in `public/_headers` blocks everything else.
- `src/kit/` must run in the browser, in Vitest and in Node.js scripts: no Astro imports, no TypeScript.
- New page: add the kind to `routes.ts`, a route file, texts in all languages, structured data in `head.ts`. `npm run check` tells you what is missing.
