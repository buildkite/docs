# Test splitting with Test Scheduler

With `bktest pool run` in [bktest](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest), all parallel jobs in a step draw work from a shared Test Scheduler pool. Each job takes a batch of tests, called a _lease_, and requests more work as it finishes. This lets faster jobs pick up more tests instead of waiting for slower jobs to finish their share.

> 📘 Private preview feature
> Test Scheduler is in private preview and must be enabled for your Buildkite organization. To request access, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

Use Test Scheduler when your test suite has uneven or unpredictable test times and some parallel jobs finish early under a fixed share. For the simplest setup, or for a test runner that pools don't support, use [test splitting](/docs/pipelines/configure/tests/test-splitting), or compare both options in [Run tests in parallel](/docs/pipelines/speed-up-builds-with-bktest).

## Supported runners and modes

For most pipelines, use `bktest pool run`. Supported runners are RSpec, pytest, Jest, Playwright, and Vitest. Vitest requires `bktest` v3.9.0 or later. If you use another runner or need to manage your own test orchestration, use the [Test Scheduler REST API](/docs/apis/rest-api/test-engine/test-scheduler) directly.

Choose how each worker runs its leases:

- **Persistent runner**: Pass the runner command after `--` to start one process per job and reuse it for every lease. Use `buildkite-rspec` from the [Ruby test collector](/docs/pipelines/configure/tests/test-collection/ruby-collectors#rspec-collector) or `buildkite-pytest` from the [Python test collector](/docs/pipelines/configure/tests/test-collection/python-collectors#pytest-collector). The collector uploads results, not bktest.
- **Native runner**: Omit the command after `--` to start a new test command for each lease. Jest, Playwright, pytest, and Vitest support this mode. Configure the test command, result path, and [result uploads](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest#using-bktest-configure-result-uploads) as you would for `bktest run`.

## Plan the pool and start workers

Run `bktest pool plan` in a separate step to discover tests and create the pool once. Pass the resulting pool ID to each `bktest pool run` worker using `BUILDKITE_TEST_ENGINE_POOL_ID` (or `--pool-id`). Without a pool ID, the worker fails unless `BUILDKITE_TEST_ENGINE_POOL_FALLBACK=true`. Use the same test discovery settings in the planner and workers so fallback discovers the same tests.

You need bktest v3.7.0 or later on the agent's `PATH`. bktest uses [OIDC through the Buildkite agent](/docs/agent/cli/reference/oidc) by default. Configure the suite's [OIDC policy](/docs/pipelines/configure/tests/test-collection/oidc) to allow `read_test_pool` and `write_test_pool` for the planning and worker jobs. The planning job also needs `read_test_plan`, and uploads need `write_uploads`. The following example policy grants these scopes along with `read_suites`:

```yaml
- iss: "https://agent.buildkite.com"
  claims:
    organization_slug: "your-org"
    pipeline_slug: "your-pipeline"
  scopes:
    - "read_suites"
    - "write_uploads"
    - "read_test_plan"
    - "read_test_pool"
    - "write_test_pool"
```

For this example, install the [persistent RSpec runner and configure its test collector](https://github.com/buildkite/bktest/blob/v3.10.0/docs/rspec.md#run-tests-in-one-rspec-process-with-bktec-pool-run).

```yaml
steps:
  - label: "Plan the RSpec pool"
    command: >
      bktest pool plan --suite-slug my-suite --test-runner rspec
      --pipeline-upload .buildkite/pool-workers.yml
```
{: codeblock-file="pipeline.yml"}

The planning command uploads the worker step using [environment variable substitution](/docs/agent/cli/reference/pipeline#environment-variable-substitution). Pass both variables to workers so they can lease from the pool or run locally when planning falls back:

```yaml
steps:
  - label: "RSpec with Test Scheduler"
    command: bktest pool run --suite-slug my-suite --test-runner rspec -- bundle exec buildkite-rspec
    parallelism: 10
    env:
      BUILDKITE_TEST_ENGINE_POOL_ID: "${BUILDKITE_TEST_ENGINE_POOL_ID}"
      BUILDKITE_TEST_ENGINE_POOL_FALLBACK: "${BUILDKITE_TEST_ENGINE_POOL_FALLBACK}"
```
{: codeblock-file=".buildkite/pool-workers.yml"}

For complete pipelines that use the [Tests Buildkite plugin](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest#installation-buildkite-plugin) to install bktest, see the [Test Scheduler pool examples](https://github.com/buildkite/bktest-examples#choose-an-example) for each supported runner. When you use the plugin, unset `BUILDKITE_TEST_ENGINE_API_ACCESS_TOKEN` in the planning and worker jobs. Test Scheduler requests need a token with job identity claims. bktest requests this token through OIDC, but the token that the plugin sets lacks these claims.

## Let Test Scheduler recommend the number of jobs

To use recommended parallelism instead of a fixed job count, add `--max-parallelism 10 --target-time 2m` to `bktest pool plan` and set `parallelism: ${BUILDKITE_TEST_ENGINE_PARALLELISM}` in the worker template. `--max-parallelism` caps the recommendation. `--target-time` is optional and sets a target duration. An empty plan recommends zero jobs.

With a fixed job count, a worker can finish without running any tests when the other workers have already leased every test in the pool. The log for that worker reports zero attempts. Recommended parallelism usually avoids this by starting only as many jobs as the pool needs.

## Handle retries and fallback

Set `--local-retry-count` on `pool run` to retry failed tests on the same worker before reporting the result. Local retries skip muted tests. Set `--pool-retry-count` on `pool plan` to let Test Scheduler retry the entire failed or errored entry, usually a test file. Any worker can pick up that retry.

If you create pools with the REST API, use an [attempt policy](/docs/apis/rest-api/test-engine/test-scheduler#attempt-policy) to decide when an entry passes or fails. Try the [version two simulator](/docs/apis/rest-api/test-engine/test-scheduler#attempt-policy-version-two-simulator) to see how retries affect the result.

If planning falls back, `pool plan` passes an empty pool ID and sets `BUILDKITE_TEST_ENGINE_POOL_FALLBACK=true`. Workers then split locally discovered tests across the parallel jobs without contacting Test Scheduler. Before leasing starts, a worker can also fall back to a local split if Test Scheduler is unavailable. Not all pool errors trigger fallback. A worker can't switch to a local split after leasing starts. Local fallback doesn't apply test selection, skipping, or muting.

For runner setup and the full set of options, see the [bktest pool run guide](https://github.com/buildkite/bktest/blob/v3.10.0/docs/pool-run.md).
