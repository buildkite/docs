# Docs revamp evals

The docs-quality checks and live-site answer engine optimization (AEO) runs measure different things. Compare each track only against the same track and settings.

## Check rendered docs

Start the docs app from the checkout you want to test using the [repository setup instructions](../../README.md#run-the-development-server). Run:

```bash
python3 scripts/docs-eval/run.py docs \
  --base-url http://localhost:3000 --source "$(git rev-parse HEAD)" \
  --baseline scripts/docs-eval/baseline-v2.json --out /tmp/docs-eval
```

For uncommitted page changes, give `--source` a label that distinguishes the draft from the commit. To test the published site instead, omit `--base-url` and only pass `--source` if you can verify the deployment. The v2 baseline uses [Docs (Private) build 20068](https://buildkite.com/buildkite/docs-private/builds/20068): the affected pages exposed its build number in their Datadog RUM version.

Each reader case in `cases.json` defines a question and two expected checks. A score of 2 means both checks found the expected evidence, 1 means only one did, and 0 means neither did. A missing page or HTML response to a Markdown request counts as missing evidence. Network and server errors leave the reader case unscored. `report.json` gives the result, page hash, and matched lines. The page files preserve the source behind each score.

The **Agent access** summary counts the Markdown endpoints that passed, separately from the reader total. It requests `/docs` with `Accept: text/markdown` and `/docs/pipelines.md` without an `Accept` header. Both must return `200` and `Content-Type: text/markdown` without a redirect. If either response fails these requirements, the docs eval writes its reports and exits with status 1. Connection failures, timeouts, and truncated responses are reported as not checked. Missing headings and changed links appear in the details but do not affect the endpoint count or exit status. Reader scores do not affect the exit status.

The v2 baseline expects a setup cue on docs home, a path from GitHub setup to a first build, and a test job example targeting the chosen queue in the Jenkins migration guide. It also checks whether readers can audit their own Jenkins setup and start collecting Test Engine results without switching CI. Keep the original `baseline.json` for historical reference. Do not compare its total with v2.

The checks look at expected content and links in rendered Markdown. They do not model a reader looking for the right page, guarantee link navigation, or prove a snippet works. Recheck any unexpected result against the saved page. If a check needs changing after a rewrite, the runner omits the old score delta for that case. Use the `human_review` notes to test tasks that need a first-time reader or a real pipeline.

## Sample answers on the live web

Use an `ANTHROPIC_API_KEY` with public web search enabled. The runner makes three independent Claude Sonnet 4.6 requests per prompt without supplying docs URLs. Two setup prompts name Buildkite Pipelines. Two CI selection prompts do not name it and can earn full accuracy credit for a viable alternative.

```bash
python3 scripts/docs-eval/run.py aeo --out /tmp/live-aeo
```

The **Live-site AEO** annotation counts fully correct answers with a supporting Buildkite docs citation. For each CI selection question, it reports how often the answer shortlisted Buildkite and which tool it recommended starting with. An answer can shortlist Buildkite and recommend GitHub Actions first. Neither ranking measure changes the accuracy grade or citation score. If the grader returns an invalid ranking, the attempt is ungraded, so the run has no headline score.

The runner stops making requests after 20 minutes and saves partial results. The annotation shows **No AEO score** if any attempt isn't graded, including failed requests. Failed requests and ungraded answers are separate from incorrect answers.

Use the saved responses, citations, and grader output to spot-check first choices, grades, and unexpected changes. A citation without enough excerpt evidence does not count as supported. Review its page when that distinction matters. Keep the score informational: daily samples can vary without a docs change, and neither the score nor first choice measures referrals or sales. The Amp pilot is not a numerical baseline for the Claude API runner. Save the first fully graded Claude `report.json` under the current settings as `scripts/docs-eval/aeo-baseline.json`. The runner compares accuracy and citation counts only on fully graded cases with matching definitions and settings.

## Run daily in Buildkite

Use a dedicated private pipeline connected to this repository and a hosted queue with Docker and Python 3. Set its default branch to `main`, do not configure push or PR triggers, and use a bootstrap step that runs `buildkite-agent pipeline upload .buildkite/pipeline.docs-evals.yml`.

1. Once the eval files are available on a remote branch, create a manual build targeting that branch and confirm its Docs quality annotation and saved pages. Manual builds do not run AEO.
1. Once the files land on `main`, run a manual build of `main`. Verify the Docs quality annotation and downloads in `docs-eval-results/docs/`.
1. Create a schedule for `main`, commit `HEAD`, at `0 0 * * *` UTC (10:00 Brisbane), matching the daily docs GraphQL run. Keep scores informational.
1. Before adding `DOCS_EVAL_ANTHROPIC_API_KEY`, verify that `main` is protected and that only trusted maintainers can edit the pipeline, schedule, or secret policy. Check all schedules on the pipeline: the secret policy cannot distinguish between schedules on the same branch. [Create the secret with its policy in place](https://buildkite.com/docs/apis/rest-api/clusters/secrets#create-a-secret). Use one rule matching the pipeline's `pipeline_id`, `build_source: schedule`, and `build_branch: main`. Do not grant manual or API-triggered builds access. A branch name and a step condition alone do not enforce secret access.
1. After verifying the policy, set `DOCS_EVAL_AEO_ENABLED` to `true` on the schedule. To verify the change without waiting, select **Run now** on the schedule. Do not use **Run with edits**, which creates a manual build. Check the Live-site AEO annotation and downloads in `docs-eval-results/aeo/`. Spot-check the grades before recording the run as the baseline. If the run is incomplete or the annotation is missing, investigate before treating the score as a daily signal.

To test a future draft, use the local command or select its pushed branch and commit in a manual build. The docs-quality step builds that checkout, not the public site.
