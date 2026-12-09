# Test collection overview

To analyze your test data in [Buildkite Test Engine](/docs/pipelines/configure/tests), you need a way to collect data from your project's test runners (for example, RSpec or minitest for Ruby, Jest or Cypress for JavaScript, or pytest for Python) and send that data to a [test suite](/docs/pipelines/configure/tests/test-suites).

The recommended starting point is to add the [Tests Buildkite plugin](https://buildkite.com/resources/plugins/buildkite-plugins/tests-buildkite-plugin/) to your pipeline. The plugin installs the [Test Engine Client](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client), requests an [OIDC](/docs/pipelines/configure/tests/test-collection/oidc) token, ensures your test suite exists, and collects the test data without changes to your application code. It works with every test runner that bktest supports, including RSpec, Jest, pytest, and `go test`. Other test runners can use the custom runner if they output JUnit XML.

Adding the Tests Buildkite plugin is the fastest way to get a test suite reporting data to Buildkite Test Engine, because the entire setup lives in `pipeline.yml`. Use a language-specific test collector instead when you want deeper framework integration—such as RSpec annotation spans, pytest custom markers, and richer per-framework execution tags. This path requires adding a library dependency to your application code, so it takes more effort to set up than the plugin-only path.

> 🚧 Use one result upload method
> Configure only one method to upload results from each test run. If both bktest and a language-specific test collector upload the same results, Test Engine records duplicate test executions. A collector is not required to use bktest. See [Configure result uploads](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client#using-bktest-configure-result-uploads) to choose an upload method.

## Setting up with the Tests plugin

To get started with a new test suite, add the Tests Buildkite plugin to the step that runs your tests. From v1.3.0, the plugin [installs the Test Engine Client as both `bktest` and `bktec`](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client#installation-buildkite-plugin), so use `bktest run` as the step command. Set `test-runner` to the runner used by your project and `suite-slug` to your Test Engine suite slug:

```yaml
steps:
  - label: "Test"
    command: bktest run
    plugins:
      - tests#v1.3.0:
          test-runner: rspec
          result-path: tmp/rspec-result.json
          suite-slug: your-suite-slug
    parallelism: 2
```

<%= render_markdown partial: 'pipelines/configure/tests/test_collection/tests_plugin_bktec_on_path' %>

The `test-runner` option specifies which test framework to use. Supported values include `rspec`, `jest`, `pytest`, `gotest`, and `cypress`. The `result-path` option tells the plugin where to write test results. The exact path depends on your runner. The plugin uploads results by default. If a language-specific collector uploads the results, set `upload-results: false` to prevent duplicate test executions.

To authenticate without a long-lived API token, set an [OIDC policy](/docs/pipelines/configure/tests/test-collection/oidc) on your suite to allow your pipeline to authenticate. Open your suite's settings page and add a policy like:

```yaml
- iss: https://agent.buildkite.com
  claims:
    organization_slug: your-org
    pipeline_slug: your-pipeline
  scopes:
    - read_suites
    - read_test_plan
    - write_test_plan
    - write_uploads
```

If OIDC is unavailable in your environment, set `BUILDKITE_ANALYTICS_TOKEN` to your suite's API token instead. See the [Tests Buildkite plugin](https://buildkite.com/resources/plugins/buildkite-plugins/tests-buildkite-plugin/) for the full list of options, including test splitting, Docker support, and dynamic parallelism.

## Migrating from the Test Collector plugin

If your pipelines use the [Test Collector plugin](https://buildkite.com/resources/plugins/buildkite-plugins/test-collector-buildkite-plugin/) to upload test results, you can switch to the Tests Buildkite plugin. The Tests Buildkite plugin uses the Test Engine Client to run tests and report results in one step, without a separate upload stage.

A typical migration replaces a Test Collector plugin step like this:

```yaml
steps:
  - label: "Run tests"
    command: "make test"
    plugins:
      - test-collector#v1.0.0:
          files: "test/junit-*.xml"
          format: "junit"
```

With a Tests Buildkite plugin step that uses `bktest run` to run tests and report results directly:

```yaml
steps:
  - label: "Run tests"
    command: bktest run
    parallelism: 5
    plugins:
      - tests#v1.3.0:
          test-runner: pytest
```

Set `test-runner` to the runner used by your project—for example, `rspec`, `pytest`, `jest`, or `gotestsum`. See the [Tests Buildkite plugin page](https://buildkite.com/resources/plugins/buildkite-plugins/tests-buildkite-plugin/) for the full list of supported runners and configuration options.

Reasons to move to the Tests Buildkite plugin:

- **Configuration-only setup:** the entire setup lives in `pipeline.yml`, with no JUnit or JSON export step required.
- **Native CLI integration:** the plugin installs the client, requests an OIDC token, ensures your test suite exists, and runs your tests with features such as [test splitting](/docs/pipelines/speed-up-builds-with-bktec).
- **Broader runner support:** works with every test runner that [bktest](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client) supports, including RSpec, Jest, pytest, and `go test`.

The Test Collector plugin remains supported for [JUnit XML import](/docs/pipelines/configure/tests/test-collection/importing-junit-xml) and [JSON import](/docs/pipelines/configure/tests/test-collection/importing-json), and is the right choice when you need to upload pre-generated test reports from a system that bktest does not drive directly.

## Language-specific test collectors

Language-specific test collectors are available for the following languages and their test runners:

- [Android](/docs/pipelines/configure/tests/test-collection/android-collectors)
- [Elixir (ExUnit)](/docs/pipelines/configure/tests/test-collection/elixir-collectors)
- [Go (gotestsum)](/docs/pipelines/configure/tests/test-collection/golang-collectors)
- [Java (using JUnit XML import)](/docs/pipelines/configure/tests/test-collection/importing-junit-xml)
- [JavaScript (Jest, Cypress, Playwright, Mocha, Jasmine, Vitest)](/docs/pipelines/configure/tests/test-collection/javascript-collectors)
- [.NET (xUnit)](/docs/pipelines/configure/tests/test-collection/dotnet-collectors)
- [Python (pytest)](/docs/pipelines/configure/tests/test-collection/python-collectors)
- [Ruby (RSpec, minitest)](/docs/pipelines/configure/tests/test-collection/ruby-collectors)
- [Rust (Cargo test)](/docs/pipelines/configure/tests/test-collection/rust-collectors)
- [Swift (XCTest)](/docs/pipelines/configure/tests/test-collection/swift-collectors)
- [Other languages or test runners](/docs/pipelines/configure/tests/test-collection/other-collectors)

You can also [create your own test collector](/docs/pipelines/configure/tests/test-collection/your-own-collectors).

## CI environment variables

If your test runner executions are automated through CI/CD, see [CI environment variables](/docs/pipelines/configure/tests/test-collection/ci-environments) to learn more about the data that test collectors (and other test collection mechanisms) send to your Buildkite test suites for reporting in test runs.

Once you have configured a test collection mechanism for your projects, you can run your tests and then analyze and report on their data through [test suites](/docs/pipelines/configure/tests/test-suites).
