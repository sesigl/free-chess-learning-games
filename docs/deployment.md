# Deployment

The website is a Cloudflare Pages project with direct upload. The name is `cloudflareProject` in `site.config.js`.
The free plan is sufficient: static files have no limit for requests or traffic.

## Publish

```bash
npm run deploy
```

The command refuses to publish when files are not committed or a check fails. After the upload it runs `npm run smoke`
against the live address: pages, security headers, cache rules, 404 page, `noindex`.

It needs two environment variables:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`: create it at <https://dash.cloudflare.com/profile/api-tokens> with the permission "Account, Cloudflare Pages, Edit".

## Automatic deployment

`.github/workflows/deploy.yml` runs after every merge to `main`: checks with unit tests, build, upload, test of the live website.
It needs the two values above as repository secrets (Settings → Secrets and variables → Actions). Without them, the run fails.
To publish again without a change: Actions → Deploy → "Run workflow".

`.github/workflows/ci.yml` runs the same checks and the browser tests for pull requests and `main`. The deployment does not wait for
the browser tests. So merge a pull request only when they are green.

## No search engines, no bots

The website is a private hobby project. The owner does not want it in search results. Do not add a sitemap, do not submit it anywhere.

- Every page has `noindex,nofollow`, and `public/_headers` sends `X-Robots-Tag` for every file, also pictures and voices.
- `public/robots.txt` asks bots to stay away. Search engines may open pages only to read `noindex`.
- `npm run check` and `npm run smoke` fail when one of these is missing.

## Roll back

Cloudflare dashboard → Workers & Pages → the project → Deployments → "Rollback to this deployment". Then fix the problem in Git.

## Own domain

1. Cloudflare dashboard → the project → Custom domains → add the domain.
2. Change `url` in `site.config.js`. Canonical addresses, `hreflang` and preview pictures follow.
3. Run `npm run deploy`.

## Imprint

German law can require an imprint. Set `operator` in `site.config.js`. The page then exists in every language and the footer links to it.
