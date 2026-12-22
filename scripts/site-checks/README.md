# Rendered docs checks

The docs pipeline checks six pages on every build: the docs homepage, the Pipelines landing page, Command step, the GraphQL Agent object, the CLI build command, and the plugins directory. These cover shared navigation, code controls, row headers, generated references, and an embedded directory. A redirect or a missing page fails the check.

The check validates HTML, flags multi-column tables without header cells, and runs axe in Chromium in light and dark themes. HTML errors, WCAG A and AA violations through WCAG 2.2, and axe best-practice findings fail the build. The log identifies the page, rule, and affected element.

## Run the weekly sweep

On Mondays (UTC), the scheduled docs evaluation build posts a warning and soft-fails the reminder step. The reminder doesn't run the sweep or track whether anyone ran it. From the repository root on the latest `main`, with Docker Compose installed and ports 3000 and 3036 free, run:

```bash
RAILS_ENV=production docker compose run --build --rm site-checks --full
```

Use `docker compose down` afterwards to stop the app and Vite. Omit `--full` to run the six-page check instead.

The full sweep validates HTML for all rendered pages under `pages/` and runs axe on the six required pages plus a sample of about 60 pages. It skips partials, the Markdown-only setup prompt, redirects, and client errors outside the required pages. Server errors fail the sweep. Report any failures with the URL, rule, and element from the log.

## Use an existing docs server

With the docs app running on port 3000 and Chrome installed, run:

```bash
BASE_URL=http://localhost:3000 PLAYWRIGHT_CHANNEL=chrome scripts/site-checks/ci.sh --full
```

Keep the Playwright version in `package.json` and the image tag and digest in `docker-compose.yml` in sync. The image supplies the matching browser binaries.
