# Run tests in parallel

[bktest](https://github.com/buildkite/bktest), the CLI for Buildkite Test Engine, uses your Test Engine [test suite](/docs/pipelines/configure/tests/test-suites) data to make your Buildkite pipelines run faster and be more reliable.

bktest offers two ways to run one test suite across parallel jobs: [test splitting](#faster-build-times-with-test-splitting) and [test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview).

| | Test splitting | Test splitting with Test Scheduler (private preview) |
| --- | --- | --- |
| How jobs get tests | Each job gets a fixed share, balanced using timing history | Jobs take batches from a shared pool as they finish |
| Command | `bktest run` | `bktest pool plan`, then `bktest pool run` |
| Pipeline shape | One parallel step | A planning step, then parallel workers |
| Runners | All runners bktest supports | RSpec, pytest, Jest, Playwright, and Vitest |
| Availability | Free, Pro, and Enterprise | Private preview, on request |
| Good fit | Simplest setup, or a runner pools don't support | Uneven or unpredictable test times, where some jobs finish early |

## Faster build times with test splitting

Intelligently partition your pipeline with bktest to substantially reduce build times on your critical path to delivery. bktest splits tests automatically based on your historical timing data, and maintains peak speed through continuous optimization and automated re-balancing.

The following image from Test Engine's test splitting setup page illustrates how this feature works.

<%= image "setup-page-summary.png", alt: "The test splitting setup page in Test Engine" %>

In this example, _without_ bktest, the test suite build time would take as long as it takes for the slowest combination of tests to run on a single partition (Buildkite job), which is 10 minutes.

Since the sum of all test executions across all agents is 16 minutes, _with_ test splitting implemented, all four partitions would take approximately 4 minutes to run, such that the overall test suite build time would be approximately 4 minutes, or a 6-minute reduction.

### Partition timeline

The test splitting setup page shows a _partition timeline_ for each run, with a bar for each partition that reflects how its test time was distributed across assigned tests.

Two breakdown views are available using the **Breakdown** dropdown:

- **Actual**: sizes each test's segment using the actual execution durations recorded for that run. This is the default view. If no actual durations match the tests in a partition, this view uses their estimated durations. If actual durations match only some tests, tests without matching data have no width.
- **Estimated**: sizes each test's segment using the estimated durations from the test plan.

Each test segment's hover card shows its estimated percentage of the partition's test time. When a matching actual duration is available, the hover card also shows the actual percentage.

The **Show Retries** checkbox, checked by default, controls whether retry execution segments are visible in the actual breakdown. Clear the checkbox to remove retry segments and rescale the remaining segments to fill the bar.

## Increase build reliability with test states

bktest uses [test state](/docs/pipelines/glossary#test-state) data from your test suite to _mute_ or _skip_ problematic tests, which [quarantines](/docs/pipelines/glossary#quarantine) them, so that [flaky tests](/docs/pipelines/glossary#flaky-test) don't affect the result of your build. Quarantining reduces build times by ensuring passing builds, first time, without having to retry jobs with failing tests.

A test marked _skip_ within a test suite won't be executed as part of its test run.

A test marked with _mute_ within a test suite will still be executed, but the result of the test will be ignored.

Buildkite recommends muting tests rather than skipping them, as a muted test will still report its result to Test Engine, so if the test's reliability improves over time, it can be re-enabled.

## Learn more

bktest and its test splitting feature are available to all customers on the [Free, Pro, and Enterprise](https://buildkite.com/pricing/) plans. Test state management is available to customers on the Pro and Enterprise plans. If you are on a legacy plan, contact sales@buildkite.com to request access to these features.

Learn more about how to [install and use bktest](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest).
