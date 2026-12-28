# Check live docs

After deployment, Buildkite Pipelines checks the live sitemap, representative pages, and the legacy URLs in [redirects.json](redirects.json). The same redirect examples run against the candidate app in RSpec. Each example must return a single 301 to the exact destination, including any fragment. The check verifies the destination's HTTP status and canonical URL, but doesn't check whether the fragment exists in the HTML.

The check also requests `llms-full.txt` and the Markdown versions of the Pipelines landing page and plugins directory. Each must return a direct 200 with the expected content type and a nonempty body. The check reads only the first 1,024 bytes of each export.

Run the sample from the repository root with Python 3.9 or later. It uses only the standard library:

```bash
python3 scripts/release-checks/check.py
```

The check retries network errors and server errors once. A failure posts a warning on the build. It doesn't delay or roll back deployment. Rerun the check and compare the failing URL with the deployed revision before attributing a problem to a release.

## Run the weekly sweep

On Mondays (UTC), the scheduled docs evaluation build checks the live sitemap and redirects. Download `live-docs.json` from the build artifacts to inspect the results. A failed check posts a warning without blocking the build.

Rails lists static redirect paths from `main`. The script requests those paths and all live sitemap pages from `https://buildkite.com`. Wildcard routes need examples in `redirects.json`.

To rerun the sweep locally, use the latest `main` checkout with the project's Ruby version and gems installed (`bundle install`):

```bash
python3 scripts/release-checks/check.py --full tmp/live-docs.json
```

The sweep reports broken destinations, loops, missing or incorrect canonical URLs, and sitemap pages that redirect. It follows redirects within `https://buildkite.com`, including links to pricing and plugins, and checks canonical URLs only on docs pages. It flags redirects to other hosts without following them. It saves the snapshot even if individual URLs fail. Outside the sample, a working redirect to the wrong page needs human review.

## Compare a migration

Before deployment, run the sweep from the revision currently in production:

```bash
python3 scripts/release-checks/check.py --full tmp/before.json
```

After deployment, switch to the new revision and run:

```bash
python3 scripts/release-checks/check.py --full tmp/after.json --before tmp/before.json
```

The second run checks old paths even if they disappeared from both the sitemap and Rails routes. Review the printed changes to sitemap membership, redirect chains, and canonical URLs against the planned moves. Changes alone don't fail the command. Keep both JSON files with the release notes if you need the comparison later.
