# Deployment

The website is a Cloudflare Pages project with direct upload. The name is `cloudflareProject` in `site.config.js`.
The free plan is sufficient: static files have no limit for requests or traffic.

## Publish

```bash
npm run deploy
```

The command refuses to publish when files are not committed or a check fails. After the upload it runs `npm run smoke`
against the live address: pages, security headers, cache rules, 404 page, sitemap.

It needs two environment variables:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`: create it at <https://dash.cloudflare.com/profile/api-tokens> with the permission "Account, Cloudflare Pages, Edit".

## Automatic deployment

`.github/workflows/ci.yml` runs all checks for every push and pull request. A push to `main` also publishes the website, if the
repository has the two values above as secrets (Settings → Secrets and variables → Actions). Without the secrets, this step is skipped.

## Roll back

Cloudflare dashboard → Workers & Pages → the project → Deployments → "Rollback to this deployment". Then fix the problem in Git.

## Own domain

1. Cloudflare dashboard → the project → Custom domains → add the domain.
2. Change `url` in `site.config.js`. Canonical addresses, `hreflang`, sitemap and preview pictures follow.
3. Run `npm run deploy`. Then add the new address in the Google Search Console and submit `/sitemap.xml`.

## Imprint

German law can require an imprint. Set `operator` in `site.config.js`. The page then exists in every language and the footer links to it.
