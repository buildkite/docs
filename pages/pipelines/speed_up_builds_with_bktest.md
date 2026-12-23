# Run tests in parallel

[bktest](https://github.com/buildkite/bktest), the CLI for Buildkite Test Engine, uses your Test Engine [test suite](/docs/pipelines/configure/tests/test-suites) data to make your Buildkite pipelines run faster and be more reliable.

bktest offers two ways to run one test suite across parallel jobs: [test splitting](/docs/pipelines/configure/tests/test-splitting) and [test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview).

| | Test splitting | Test splitting with Test Scheduler (private preview) |
| --- | --- | --- |
| How jobs get tests | Each job gets a fixed share, balanced using timing history | Jobs take batches from a shared pool as they finish |
| Command | `bktest run` | `bktest pool plan`, then `bktest pool run` |
| Pipeline shape | One parallel step | A planning step, then parallel workers |
| Runners | All runners bktest supports | RSpec, pytest, Jest, Playwright, and Vitest |
| Availability | Free, Pro, and Enterprise | Private preview, on request |
| Good fit | Simplest setup, or a runner pools don't support | Uneven or unpredictable test times, where some jobs finish early |

## Faster build times with test splitting

Test splitting documentation, including the worked example and partition timeline, has moved to [Test splitting](/docs/pipelines/configure/tests/test-splitting):

- <a id="faster-build-times-with-test-splitting-partition-timeline"></a>[Partition timeline](/docs/pipelines/configure/tests/test-splitting#how-test-splitting-works-partition-timeline)

## Increase build reliability with test states

bktest uses [test state](/docs/pipelines/glossary#test-state) data from your test suite to _mute_ or _skip_ problematic tests, which [quarantines](/docs/pipelines/glossary#quarantine) them, so that [flaky tests](/docs/pipelines/glossary#flaky-test) don't affect the result of your build. Quarantining reduces build times by ensuring passing builds, first time, without having to retry jobs with failing tests.

A test marked _skip_ within a test suite won't be executed as part of its test run.

A test marked with _mute_ within a test suite will still be executed, but the result of the test will be ignored.

Buildkite recommends muting tests rather than skipping them, as a muted test will still report its result to Test Engine, so if the test's reliability improves over time, it can be re-enabled.

Test states apply to both test splitting and Test Scheduler (private preview) for supported test frameworks. Check the [CLI runner features](https://github.com/buildkite/bktest#cli-runner-features) table for your framework's muting and skipping support.

## Learn more

bktest and its test splitting feature are available to all customers on the [Free, Pro, and Enterprise](https://buildkite.com/pricing/) plans. Test state management is available to customers on the Pro and Enterprise plans. Test Scheduler (private preview) is available on request by contacting Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com). If you are on a legacy plan, contact sales@buildkite.com to request access to these features.

To get started, [install and configure bktest](/docs/pipelines/configure/tests/bktest/installing-and-using-bktest), then follow [Test splitting](/docs/pipelines/configure/tests/test-splitting) or [Test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview).
