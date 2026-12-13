# ClipZero website

The website for [ClipZero](https://github.com/al3xwarrior/ClipZero), a free, open-source game clip recorder for Windows.

For the app, downloads, documentation and issues, see the main repository: https://github.com/al3xwarrior/ClipZero

## Hosting

Serve the HTML, assets, CSS, JS, robots.txt, llms.txt and sitemap.xml from the root of https://clipzero.app/. Everything is static. The host needs no build step or Node installation. Keep the route directories intact and exclude development files such as `.git`, `scripts` and `node_modules` from the published files.

- Serve each directory's `index.html` at its trailing-slash URL. Redirect variants such as `/faq` and `/faq/index.html` to `/faq/`. Keep `/about.html` and `/privacy.html` at their existing addresses.
- Use `/404.html` as the error document for missing paths and preserve HTTP status 404.
- After publishing, verify the canonical host and submit [sitemap.xml](https://clipzero.app/sitemap.xml) in Google Search Console.

## Updating search and sharing metadata

Edit the page titles, descriptions and FAQ answers directly in the HTML. Edit benchmark values in `js/data.js`. Run `node scripts/refresh.mjs` from this directory with Node 24 to refresh the marked HTML blocks, comparison tables and crawler files. Include the regenerated files with your changes. For a new page, add its URL to the script's path list and add a matching social image.

The 1200 × 630 social images are ready to serve. To change their text or design, edit `scripts/cards.cjs`, install its optional local dependency with `npm install --no-save --package-lock=false @napi-rs/canvas@1.2.1` and run `node scripts/cards.cjs`.
