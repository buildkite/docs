# Rendered docs checks

The docs pipeline checks six pages on every build: the docs homepage, the Pipelines landing page, Command step, the GraphQL Agent object, the CLI build command, and the plugins directory. These cover shared navigation, code controls, row headers, generated references, and an embedded directory. A redirect or a missing page fails the check.

The check validates HTML, flags multi-column tables without header cells, and runs axe in Chromium in light and dark themes. HTML errors, WCAG A and AA violations through WCAG 2.2, and axe best-practice findings fail the build. The log identifies the page, rule, and affected element.

Each page must also serve a non-empty `.md` response with status `200` and content type `text/markdown`. The check reads `/docs/llms.txt` and its topic guides, then checks the first docs link in each. It requests `buildkite.com/docs/` links from the app under test, without following redirects. A missing or empty index, a guide without docs links, or a broken sampled target fails the build.

Muffet checks internal HTML links separately. Failures outside the [existing exemptions](../../.buildkite/steps/link-checking-rules.yaml) block the build. External link failures remain non-blocking.

## Run the weekly sweep

On Mondays (UTC), the scheduled docs evaluation build runs the full sweep against `main`. If the check fails, the build shows a warning and the job log lists the findings. The weekly check doesn't block the build.

To rerun the sweep locally, install Docker Compose and free ports 3000 and 3036. From the repository root on the latest `main`, run:

```bash
RAILS_ENV=production docker compose run --build --rm site-checks --full
```

Use `docker compose down` afterwards to stop the app and Vite. Omit `--full` to run the six-page check instead.

The full sweep checks every docs target in the indexes. It also checks HTML and Markdown for pages under `pages/`, including pages absent from `llms.txt`. It skips partials, the Markdown-only setup prompt, and redirects outside the six required pages. Client and server errors fail the sweep. Separately hosted SDK references are outside the local app.

The sweep checks that the Markdown contains the text of the main HTML `h1` and `h2` headings, except for the homepage's marketing headline. This can catch missing sections but doesn't prove the entire article matches. The sweep runs axe on the six required pages plus a sample of about 60 pages.

## Use an existing docs server

With the docs app running on port 3000 and Chrome installed, run:

```bash
BASE_URL=http://localhost:3000 PLAYWRIGHT_CHANNEL=chrome scripts/site-checks/ci.sh --full
```

Keep the Playwright version in `package.json` and the image tag and digest in `docker-compose.yml` in sync. The image supplies the matching browser binaries.
