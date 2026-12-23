# Manual test selection

Manual test selection runs only the tests you list, instead of the full test suite. You decide which tests a build needs, for example, the specs related to the files changed on a feature branch, and [bktest](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest), the CLI for Buildkite Test Engine, passes that list to Test Engine with the test plan request.

bktest still discovers the full suite and sends it to Test Engine as the set of _candidates_. Test Engine keeps the candidates that match your list, then splits the selected tests across your parallel jobs using historical timing data. You can [review the selection on the build's Orchestration page](#review-selection-in-orchestration).

Manual test selection works with every runner that bktest supports. The `manual-selection-command` option requires the [Tests Buildkite plugin](https://buildkite.com/resources/plugins/buildkite-plugins/tests-buildkite-plugin/) v1.1.0 or later and CLI v3.3.0 or later. Before v3.6.0, the CLI shipped as `bktec` only.

The examples use plugin v1.3.0, which installs both `bktest` and `bktec`.

<%= render_markdown partial: 'pipelines/configure/tests/test_collection/tests_plugin_bktec_on_path' %>

## Set up manual test selection

The Tests Buildkite plugin runs your selection command before the step's command and passes the printed selectors to bktest.

1. Create a `.buildkite/select-tests.sh` script that prints the tests to run, one [selector](/docs/pipelines/configure/tests/test-splitting#selector-based-test-splitting) per line. For most test runners, a selector is the test file path. The following example prints the RSpec spec files changed on the current branch. Replace the `git diff` command with your own selection logic:

    ```bash
    #!/usr/bin/env bash
    set -euo pipefail

    base_branch="${BUILDKITE_PULL_REQUEST_BASE_BRANCH:-main}"
    git fetch origin "${base_branch}" >&2

    # Print the spec files that were added or changed on this branch
    git diff --name-only --diff-filter=d --relative \
      "origin/${base_branch}...HEAD" -- '*_spec.rb'
    ```

    The plugin treats each line that the command prints to standard output as a selector, so send any other output to standard error. Make the script executable with `chmod +x .buildkite/select-tests.sh`.

    List each selector as bktest discovers it. Selectors are relative to the directory that bktest runs in, without a location prefix. If bktest runs in a subdirectory, such as `backend` in a monorepo, replace `--relative` with `--relative=backend`.

1. Add a step to your `pipeline.yml` file that runs `bktest run` with the Tests Buildkite plugin, and set `manual-selection-command` to the script:

    ```yaml
    steps:
      - label: "Run selected tests"
        command: "bktest run"
        parallelism: 10
        plugins:
          - tests#v1.3.0:
              test-runner: rspec
              result-path: tmp/rspec-result.json
              manual-selection-command: ".buildkite/select-tests.sh"
    ```

    Setting `manual-selection-command` sets the selection strategy to `manual`, so the step doesn't need any selection flags.

Each parallel job runs the selection command. The jobs in a step share one test plan, so the command must print the same list in every job. If the command fails, the job fails. If the command prints no tests, the jobs pass without running any tests.

If none of the listed selectors match a test that bktest discovers, `bktest run` and `bktest plan` fail. To pass the job even when nothing matches, set `fail-on-no-tests: false` in the plugin configuration. When fewer tests are selected than there are parallel jobs, the remaining jobs exit without running tests. To size the step to the selected tests, [use dynamic parallelism](#use-manual-selection-with-dynamic-parallelism).

## Use manual selection with dynamic parallelism

To size the test step to the selected tests, run the selection command on a planning step that runs `bktest plan`, and set a maximum parallelism and target time. bktest creates the test plan, then uploads the test step with the parallelism needed to reach the target time. The selection command only runs once, on the planning step. Learn more in [Dynamic parallelism](/docs/pipelines/configure/tests/test-splitting#dynamic-parallelism).

```yaml
steps:
  - label: "Plan selected tests"
    key: "plan-selected-tests"
    command: "bktest plan --pipeline-upload .buildkite/selected-tests-template.yml"
    plugins:
      - tests#v1.3.0:
          test-runner: rspec
          result-path: tmp/rspec-result.json
          max-parallelism: 10
          target-time: 2m
          manual-selection-command: ".buildkite/select-tests.sh"
```
{: codeblock-file="pipeline.yml"}

The test step in the pipeline template uses the plan created by `bktest plan`. The test step doesn't need `manual-selection-command` because the plan already contains the selected tests:

```yaml
steps:
  - label: "Run selected tests"
    command: "bktest run"
    depends_on: "plan-selected-tests"
    parallelism: ${BUILDKITE_TEST_ENGINE_PARALLELISM}
    plugins:
      - tests#v1.3.0:
          test-runner: rspec
          result-path: tmp/rspec-result.json
          plan-identifier: ${BUILDKITE_TEST_ENGINE_PLAN_IDENTIFIER}
```
{: codeblock-file=".buildkite/selected-tests-template.yml"}

If the selection command prints no tests, `bktest plan` doesn't upload the test step.

## Use manual selection with Test Scheduler

Manual test selection also works with [test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview). Run the selection command only on the `bktest pool plan` step, not on the `bktest pool run` worker step, because the pool already contains the selected tests.

The `manual-selection-command` option in the Tests Buildkite plugin exports `BUILDKITE_TEST_ENGINE_SELECTION_STRATEGY=manual` and `BUILDKITE_TEST_ENGINE_SELECTION_SELECTORS`, which `bktest pool plan` reads automatically. When you use the plugin with Test Scheduler, unset `BUILDKITE_TEST_ENGINE_API_ACCESS_TOKEN` before running `bktest pool plan` so bktest requests an OIDC token with the job identity claims that Test Scheduler requires:

```yaml
steps:
  - label: "Plan selected tests"
    command: |
      unset BUILDKITE_TEST_ENGINE_API_ACCESS_TOKEN
      bktest pool plan --pipeline-upload .buildkite/pool-workers.yml
    plugins:
      - tests#v1.3.0:
          test-runner: rspec
          manual-selection-command: ".buildkite/select-tests.sh"
```
{: codeblock-file="pipeline.yml"}

You can also pass `--selection-strategy manual` with `--selection-param selectors=...` (or set `BUILDKITE_TEST_ENGINE_SELECTION_SELECTORS`) directly to `bktest pool plan` without the plugin. Configure the worker template as described in [Plan the pool and start workers](/docs/pipelines/configure/tests/test-scheduler#plan-the-pool-and-start-workers).

When no listed selectors match a discovered test, `bktest pool plan` behaves differently from `bktest run` and `bktest plan`:

- `bktest pool plan` doesn't accept `--fail-on-no-tests` and ignores the plugin's `fail-on-no-tests` option. An unmatched selection creates an empty pool and exits with status `0`.
- With a fixed worker `parallelism`, workers see that the pool is already consumed and exit without running tests.
- With `--max-parallelism` (`max-parallelism` in the plugin), `bktest pool plan` sets `BUILDKITE_TEST_ENGINE_PARALLELISM` to `0`. If the worker step uses that value for `parallelism`, Buildkite Pipelines ignores the step and runs no jobs.

Because an unmatched selection doesn't fail the step, a mistake in your selection script can let the build pass without running any tests.

## Run selected tests in Docker

The plugin runs the selection command on the agent before the step's command, and passes the selected tests to bktest in the `BUILDKITE_TEST_ENGINE_SELECTION_SELECTORS` environment variable. When bktest runs inside a container using the [Docker plugin](https://buildkite.com/resources/plugins/buildkite-plugins/docker-buildkite-plugin/), add this variable to the Docker plugin's `environment` attribute. The Docker plugin's `propagate-environment` option doesn't pass it to the container. Without this variable, bktest sends no selectors and the job fails.

```yaml
steps:
  - label: "Run selected tests"
    command: "bktest run"
    parallelism: 10
    plugins:
      - tests#v1.3.0:
          test-runner: rspec
          result-path: tmp/rspec-result.json
          client-os: linux
          manual-selection-command: ".buildkite/select-tests.sh"
      - docker#v5.13.0:
          image: "ruby:3.4"
          expand-volume-vars: true
          volumes:
            - "$$BUILDKITE_TEST_ENGINE_CLIENT_PATH:/usr/local/bin/bktest"
          propagate-environment: true
          environment:
            - BUILDKITE_TEST_ENGINE_SELECTION_SELECTORS
```
{: codeblock-file="pipeline.yml"}

## Check the selection in the job log

bktest prints a planning summary at the start of each job, showing the selection this job requested and the selection that Test Engine applied:

```
Requested
  Selection strategy: manual
    selectors = <3 nonblank entries; 92 bytes>
  Parallelism: 10 (fixed)

Selection summary
  Applied strategy: manual
  Selected: 3 of 412 test selectors (0.7%)
  Estimated compute: 72.4s of 2304s (3.1%)
  Candidate timing coverage: 96%
```

Test Engine caches each test plan, so retrying a job reuses the original selection, even if the list has changed. The summary then shows `Using existing plan`. Start a new build to select tests again.

## Git metadata

When a selection strategy is set, bktest also sends git metadata with the test plan request, including the full `git diff` against the base branch, which contains your source changes. Manual selection doesn't need this metadata. To turn it off, set `BUILDKITE_TEST_ENGINE_COLLECT_GIT_METADATA` to `false` in the pipeline-level `env`.

## Review selection in Orchestration

Each build page's **Tests** tab includes an **Orchestration** page, which shows how bktest selected and split the tests in each test plan used in the build. To open it, select the build's **Tests** tab, then select **Orchestration**. A test plan appears once a job using it finishes.

<%= image "orchestration-page.png", width: 2848/2, height: 1372/2, alt: "The Orchestration page on the build Tests tab, showing the partition timeline and a test plan panel with Test selection, Test splitting, and Test results cards" %>

The estimated time saved rows on the **Test selection** card only appear when at least half of the candidates have timing history. **Estimated test wall-clock time saved** only appears for steps with a fixed parallelism.

When at least one test was selected, the panel also shows a **Selection map** of the suite's test files, with the selected files in purple. Plans that mix test files or selectors with individual tests show **Coverage map unavailable for plans with mixed test formats** instead.

<%= image "selection-map.png", width: 2696/2, height: 586/2, alt: "The selection map, showing the suite's spec files grouped by directory, with the selected files in purple and the other files in gray" %>
