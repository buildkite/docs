# Test splitting

With `bktest run` in [bktest](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest), each parallel job in a Buildkite Pipelines step gets a fixed share of your test suite, balanced automatically using historical timing data from Buildkite Test Engine. bktest maintains peak speed through continuous optimization and automated re-balancing.

Use test splitting for the simplest parallel setup, or for a test runner that Test Scheduler pools don't support. Compare test splitting with [test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview) in [Run tests in parallel](/docs/pipelines/speed-up-builds-with-bktest).

## How test splitting works

The following image from the Buildkite Test Engine test splitting setup page illustrates how this feature works.

<%= image "setup-page-summary.png", alt: "The test splitting setup page in Test Engine" %>

In this example, _without_ bktest, the test suite build time would take as long as it takes for the slowest combination of tests to run on a single partition (Buildkite job), which is 10 minutes.

Since the sum of all test executions across all agents is 16 minutes, _with_ test splitting implemented, all four partitions would take approximately four minutes to run, such that the overall test suite build time would be approximately four minutes, or a six-minute reduction.

### Partition timeline

The test splitting setup page shows a _partition timeline_ for each run, with a bar for each partition that reflects how its test time was distributed across assigned tests.

Two breakdown views are available using the **Breakdown** dropdown:

- **Actual**: sizes each test's segment using the actual execution durations recorded for that run. This is the default view. If no actual durations match the tests in a partition, this view uses their estimated durations. If actual durations match only some tests, tests without matching data have no width.
- **Estimated**: sizes each test's segment using the estimated durations from the test plan.

Each test segment's hover card shows its estimated percentage of the partition's test time. When a matching actual duration is available, the hover card also shows the actual percentage.

The **Show Retries** checkbox, checked by default, controls whether retry execution segments are visible in the actual breakdown. Clear the checkbox to remove retry segments and rescale the remaining segments to fill the bar.

## Update the pipeline step

Before updating your pipeline step, [install bktest](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest#installation), [configure result uploads](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest#using-bktest-configure-result-uploads), and [configure environment variables](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest#using-bktest-configure-environment-variables).

With the environment variables configured, update your pipeline step to run `bktest run` instead of running RSpec or Jest directly. The following example pipeline step partitions an RSpec test suite across 10 jobs and uses the built-in `bktest` upload:

```yaml
steps:
  - label: "RSpec"
    command: bktest run
    parallelism: 10
    env:
      BUILDKITE_TEST_ENGINE_RESULT_PATH: tmp/rspec-result.json
      BUILDKITE_TEST_ENGINE_SUITE_SLUG: my-suite
      BUILDKITE_TEST_ENGINE_TEST_RUNNER: rspec
      BUILDKITE_TEST_ENGINE_UPLOAD_RESULTS: "true"
```
{: codeblock-file="pipeline.yml"}

## Selector-based test splitting

bktest v3 uses [selector-based test splitting](https://github.com/buildkite/bktest#selector-based-test-splitting) by default for every supported test runner. A selector identifies a unit of work that a test runner can execute. Buildkite Test Engine matches each selector to historical test executions and uses their durations to balance work across parallel jobs. The [bktest documentation](https://github.com/buildkite/bktest#runner-guides) explains how bktest discovers the selector for each runner.

bktest v2 (released as `bktec`) continues to use file-based test splitting. Before upgrading, see [Migrating from v2 to v3](https://github.com/buildkite/bktest/blob/main/docs/migrating-to-v3.md) for collector version recommendations, location-prefix implications, Go and custom runner requirements, and behavior when selector history is unavailable.

## Dynamic parallelism

Instead of setting a fixed `parallelism` value in the pipeline step, you can let the CLI (v2.0.0 or later) choose a value based on a target time for the test run. This is useful when feature branch builds run only the tests relevant to the changes.

Run `bktest plan` (`bktec plan` before v3.6.0) with the [`--max-parallelism` and `--target-time` flags](#dynamic-parallelism-bktest-plan-flags). The CLI generates a test plan and estimates the `parallelism` needed to meet the target time. The CLI then [uploads a dynamic pipeline](/docs/agent/cli/reference/pipeline) using the specified pipeline template.

In the following example, the `test-selection.sh` script is assumed to generate a list of test files, one per line, relevant to the changes in a feature branch.

```yaml
steps:
  - name: "Test selection"
    command: test-selection.sh > selected-files.txt

  - wait: ~

  - name: "Dynamic pipeline"
    key: "dynamic-pipeline"
    command: bktest plan --max-parallelism 10 --target-time 2m --files selected-files.txt --pipeline-upload .buildkite/dynamic-pipeline-template.yml
```
{: codeblock-file="pipeline.yml"}

In this example pipeline, bktest uploads a dynamic pipeline using `.buildkite/dynamic-pipeline-template.yml` by invoking `buildkite-agent pipeline upload`. Learn more about the [bktest plan additional environment variables](#dynamic-parallelism-bktest-plan-additional-environment-variables) generated during pipeline uploads.

These variables can be used in the template file provided to the `--pipeline-upload` flag, where you can use [environment variable substitution](/docs/agent/cli/reference/pipeline#environment-variable-substitution) to obtain their values.

```yaml
steps:
  - command: "bktest run --plan-identifier ${BUILDKITE_TEST_ENGINE_PLAN_IDENTIFIER}"
    name: "bktest run"
    depends_on: "dynamic-pipeline"
    parallelism: ${BUILDKITE_TEST_ENGINE_PARALLELISM}
```
{: codeblock-file=".buildkite/dynamic-pipeline-template.yml"}

### bktest plan flags

The `bktest plan` command supports the following flags, which control the behavior of the dynamic parallelism test plan. Each flag's value alternatively can be supplied using an environment variable.

<table class="responsive-table">
  <tbody>
    <tr>
      <td><code>--max-parallelism</code></td>
      <td>
        The maximum allowed parallelism for a dynamic parallelism test plan.
        <br>
        <strong>Environment variable:</strong>
        <code>$BUILDKITE_TEST_ENGINE_MAX_PARALLELISM</code>
      </td>
    </tr>
    <tr>
      <td><code>--target-time</code></td>
      <td>
        Target duration for each node, for example, <code>2m30s</code>.
        The test planner will attempt to split the test plan into equal duration buckets of this duration and calculate the optimum parallelism to achieve this, up to the value supplied to <code>--max-parallelism</code>
        <br>
        <strong>Environment variable:</strong>
        <code>$BUILDKITE_TEST_ENGINE_TARGET_TIME</code>
      </td>
    </tr>
    <tr>
      <td><code>--files</code></td>
      <td>
        Path to a file containing a newline separated list of test file names to be executed.
        <br>
        <strong>Environment variable:</strong>
        <code>$BUILDKITE_TEST_ENGINE_FILES</code>
      </td>
    </tr>
  </tbody>
</table>

### bktest plan additional environment variables

The `bktest plan` command generates the following additional environment variables when uploading the pipeline.

<table class="responsive-table">
  <tbody>
    <tr>
      <td><code>BUILDKITE_TEST_ENGINE_PLAN_IDENTIFIER</code></td>
      <td>The identifier of the test plan generated by <code>bktest plan</code>.</td>
    </tr>
    <tr>
      <td><code>BUILDKITE_TEST_ENGINE_PARALLELISM</code></td>
      <td>The parallelism estimated by the test planner to achieve the requested target build time.</td>
    </tr>
  </tbody>
</table>
