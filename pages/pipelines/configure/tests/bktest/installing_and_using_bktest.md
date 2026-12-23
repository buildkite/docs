# Installing and using bktest

[`bktest`](https://github.com/buildkite/bktest#installation) is the CLI for Buildkite Test Engine. CLI v3.6.0 introduced the `bktest` command. Earlier releases shipped only as `bktec`. Existing `bktec` commands and pinned installations still work.

## Installation

### GitHub downloads

For direct downloads, choose a specific CLI release tag, such as [v3.6.0](https://github.com/buildkite/bktest/releases/tag/v3.6.0). The repository also publishes test collectors, so its GitHub **Latest** release may not be a CLI release. CLI binaries are available for Linux, macOS, and Windows on AMD64 and ARM64.

To migrate a GitHub download script, change both the repository and the asset prefix. For Linux AMD64 at v3.6.0, switch from [`bktec_3.6.0_linux_amd64`](https://github.com/buildkite/test-engine-client/releases/download/v3.6.0/bktec_3.6.0_linux_amd64) to [`bktest_3.6.0_linux_amd64`](https://github.com/buildkite/bktest/releases/download/v3.6.0/bktest_3.6.0_linux_amd64). Download [`bktest_3.6.0_checksums.txt`](https://github.com/buildkite/bktest/releases/download/v3.6.0/bktest_3.6.0_checksums.txt) from that same release and verify the SHA-256 entry for the exact filename before running or renaming the binary. Follow the [installation guide](https://github.com/buildkite/bktest#installation) for verification commands, Windows instructions, and the retained [legacy download routes](https://github.com/buildkite/bktest#existing-install-routes).

### Go

With Go 1.27.3 or later, install the `bktest` executable from the `github.com/buildkite/bktest/v3` module:

```shell
go install github.com/buildkite/bktest/v3/cmd/bktest@v3.6.0
```

Ensure `GOBIN` (or `$(go env GOPATH)/bin` if `GOBIN` is unset) is on your `PATH`. If your pipeline already uses `go install github.com/buildkite/test-engine-client/v3` with a version pin, keep its existing rename or wrapper: that path still installs an executable named `test-engine-client`.

### Debian

The Debian registry still uses the `test-engine-client-deb` name. Starting with v3.7.0, you can install the `bktest` package, which depends on the `bktec` package and installs both commands. Existing `bktec` package installations also provide both commands from v3.6.0.

1. Ensure you have curl and gpg installed first:

    ```shell
    apt update && apt install curl gpg -y
    ```

1. Install the registry signing key:

    ```shell
    curl -fsSL "https://packages.buildkite.com/buildkite/test-engine-client-deb/gpgkey" | gpg --dearmor -o /etc/apt/keyrings/buildkite_test-engine-client-deb-archive-keyring.gpg
    ```

1. Configure the registry:

    ```shell
    echo -e "deb [signed-by=/etc/apt/keyrings/buildkite_test-engine-client-deb-archive-keyring.gpg] https://packages.buildkite.com/buildkite/test-engine-client-deb/any/ any main\ndeb-src [signed-by=/etc/apt/keyrings/buildkite_test-engine-client-deb-archive-keyring.gpg] https://packages.buildkite.com/buildkite/test-engine-client-deb/any/ any main" > /etc/apt/sources.list.d/buildkite-buildkite-test-engine-client-deb.list
    ```

1. Install the package:

    ```shell
    apt update && apt install bktest
    ```

### Red Hat

The RPM registry still uses the `test-engine-client-rpm` name. Starting with v3.7.0, you can install the `bktest` package, which depends on the `bktec` package and installs both commands. Existing `bktec` package installations also provide both commands from v3.6.0.

1. Configure the registry:

    ```shell
    echo -e "[test-engine-client-rpm]\nname=Test Engine Client - rpm\nbaseurl=https://packages.buildkite.com/buildkite/test-engine-client-rpm/rpm_any/rpm_any/\$basearch\nenabled=1\nrepo_gpgcheck=1\ngpgcheck=0\ngpgkey=https://packages.buildkite.com/buildkite/test-engine-client-rpm/gpgkey\npriority=1" > /etc/yum.repos.d/test-engine-client-rpm.repo
    ```

1. Install the package:

    ```shell
    dnf install -y bktest
    ```

### macOS

For a new [Homebrew](https://brew.sh) installation, use the `bktest` alias in the [official Buildkite tap](https://github.com/buildkite/homebrew-buildkite):

```shell
brew tap buildkite/buildkite
brew trust --formula buildkite/buildkite/bktec
brew install buildkite/buildkite/bktest
```

The alias uses the existing `bktec` formula. It installs both commands and does not create a separate Homebrew update channel. If you already installed `bktec` through this tap, you don't need to reinstall it under the new name.

### Docker

The official [Docker Hub image](https://hub.docker.com/r/buildkite/test-engine-client/tags) still uses the `buildkite/test-engine-client` repository. The v3.6.0 image includes both commands and keeps `bktec` as the entrypoint.

To run a pinned version of bktest using Docker:

```shell
docker run --rm buildkite/test-engine-client:v3.6.0 --version
```

Or, to add the `bktest` executable to your Docker image, include the following in your Dockerfile:

```dockerfile
COPY --from=buildkite/test-engine-client:v3.6.0 /usr/local/bin/bktest /usr/local/bin/bktest
```

### Buildkite plugin

The [Tests Buildkite plugin](https://buildkite.com/resources/plugins/buildkite-plugins/tests-buildkite-plugin/) installs bktest automatically. From plugin v1.3.0, a plugin-managed install puts both `bktest` and `bktec` on the `PATH`, so existing pipelines can keep calling `bktec`. Plugin v1.2.0 and earlier install only `bktec`. When you don't set `client-version`, the plugin looks up the latest version in the [legacy GitHub release channel](https://github.com/buildkite/test-engine-client/releases/latest).

If `bktec` is already on the `PATH` and no `client-version`, `client-os`, or `client-arch` is configured, the plugin uses that binary instead of downloading one, and doesn't add `bktest`. In this case, keep calling `bktec`, or set `client-version` to make the plugin install both commands.

To manage the installation yourself, set `install-client: false` and make sure the command that the step calls is on the `PATH`:

```yaml
steps:
  - label: "RSpec"
    command: bktest run
    plugins:
      - tests#v1.3.0:
          test-runner: rspec
          install-client: false
```
{: codeblock-file="pipeline.yml"}

<a id="using-bktec"></a>

## Using bktest

For the current list of test frameworks bktest supports, see the [CLI runner features](https://github.com/buildkite/bktest#cli-runner-features) table.

If your testing framework is not supported, get in touch through support@buildkite.com or submit a pull request.

Once you have [installed the bktest binary](#installation) and it is executable in your pipeline, [configure result uploads](#using-bktest-configure-result-uploads) and [environment variables](#using-bktest-configure-environment-variables). Then set up your pipeline step for [test splitting](/docs/pipelines/configure/tests/test-splitting#update-the-pipeline-step) or [test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview).

<a id="using-bktec-configure-result-uploads"></a>

### Configure result uploads

A [language-specific test collector](/docs/pipelines/configure/tests/test-collection) is not required to use bktest. Configure one of these methods to upload results from each test run:

- **Built-in CLI upload**: With CLI v2.7.0 or later, set `BUILDKITE_TEST_ENGINE_UPLOAD_RESULTS` to `true`. Do not configure a language-specific collector to upload the same results.
- **Language-specific collector**: Install and configure the collector, then set `BUILDKITE_TEST_ENGINE_UPLOAD_RESULTS` to `false`. The collector uploads the results while bktest continues to run and split the tests.

Built-in uploads require either a suite token in `BUILDKITE_ANALYTICS_TOKEN` or an [OIDC policy](/docs/pipelines/configure/tests/test-collection/oidc) that grants the `write_uploads` scope.

> 🚧 Avoid duplicate test executions
> Do not activate both result upload methods for the same test run. If bktest and a language-specific collector both upload the results, Test Engine records duplicate test executions.

When you invoke bktest directly, built-in uploads are disabled by default. The Tests Buildkite plugin enables built-in uploads by default. Set `upload-results: false` when a language-specific collector uploads the results.

<a id="using-bktec-selector-based-test-splitting"></a>

### Selector-based test splitting

Selector-based test splitting documentation has moved to [Test splitting](/docs/pipelines/configure/tests/test-splitting#selector-based-test-splitting).

<a id="using-bktec-configure-environment-variables"></a>

### Configure environment variables

bktest uses a number of [predefined](#predefined-environment-variables) and [mandatory](#mandatory-environment-variables) environment variables, as well as several optional ones for either [RSpec](#optional-rspec-environment-variables) or [Jest](#optional-jest-environment-variables).

<h4 id="predefined-environment-variables">Predefined environment variables</h4>

By default, the following predefined environment variables are available to your testing environment and do not need any further configuration. If, however, you use Docker or some other type of containerization tool to run your tests, and you wish to use these predefined environment variables in these tests, you may need to expose these environment variables to your containers.

<table class="Docs__attribute__table">
  <tbody>
    <% TEST_SPLITTING_ENV['predefined'].each do |var| %>
      <tr id="<%= var['name'] %>">
        <th>
          <code><%= var['name'] %> <a class="Docs__attribute__link" href="#<%= var['name'] %>">#</a></code>
        </th>
        <td>
          <% var['desc'].each do |d| %>
              <%= render_markdown(text: d) %>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

<h4 id="mandatory-environment-variables">Mandatory environment variables</h4>

The following mandatory environment variables must be set.

<table class="Docs__attribute__table">
  <tbody>
    <% TEST_SPLITTING_ENV['mandatory'].each do |var| %>
      <tr id="<%= var['name'] %>">
        <th>
          <code><%= var['name'] %> <a class="Docs__attribute__link" href="#<%= var['name'] %>">#</a></code>
        </th>
        <td>
          <% var['desc'].each do |d| %>
            <%= render_markdown(text: d) %>
          <% end %>

          <% if var['note'].present? %>
            <section class="callout callout--info">
              <% var['note'].each do |d| %>
                <%= render_markdown(text: d) %>
              <% end %>
            </section>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

<h4 id="result-upload-environment-variables">Result upload environment variables</h4>

The following optional environment variable controls whether `bktest` uploads test results.

<table class="Docs__attribute__table">
  <tbody>
    <% TEST_SPLITTING_ENV['optional']['result_upload'].each do |var| %>
      <tr id="<%= var['name'] %>">
        <th>
          <code><%= var['name'] %> <a class="Docs__attribute__link" href="#<%= var['name'] %>">#</a></code>
          <p class="Docs__attribute__env-var">
            <strong>Default</strong>:<br>
            <code><%= var['default'] %></code>
          </p>
        </th>
        <td>
          <% var['desc'].each do |d| %>
            <%= render_markdown(text: d) %>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

<h4 id="optional-environment-variables">Authentication environment variables</h4>

The following optional environment variables control authentication for `bktest` and test collection in the configured runner.

<table class="Docs__attribute__table">
  <tbody>
    <% TEST_SPLITTING_ENV['optional']['auth'].each do |var| %>
      <tr id="<%= var['name'] %>">
        <th>
          <code><%= var['name'] %> <a class="Docs__attribute__link" href="#<%= var['name'] %>">#</a></code>
        </th>
        <td>
          <% var['desc'].each do |d| %>
            <%= render_markdown(text: d) %>
          <% end %>

          <% if var['note'].present? %>
            <section class="callout callout--info">
              <% var['note'].each do |d| %>
                <%= render_markdown(text: d) %>
              <% end %>
            </section>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

<h4 id="optional-rspec-environment-variables">Optional RSpec environment variables</h4>

The following optional RSpec environment variables can also be used to configure bktest's behavior.

<table class="Docs__attribute__table">
  <tbody>
    <% TEST_SPLITTING_ENV['optional']['rspec'].each do |var| %>
      <tr id="<%= var['name'] %>">
        <th>
          <code><%= var['name'] %> <a class="Docs__attribute__link" href="#<%= var['name'] %>">#</a></code>
          <p class="Docs__attribute__env-var">
            <strong>Default</strong>:<br>
            <code><%= var['default'] || "-" %></code>
          </p>
        </th>
        <td>
          <% var['desc'].each do |d| %>
            <%= render_markdown(text: d) %>
          <% end %>

          <% if var['note'].present? %>
            <section class="callout callout--info">
              <% var['note'].each do |d| %>
                <%= render_markdown(text: d) %>
              <% end %>
            </section>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

<h4 id="optional-jest-environment-variables">Optional Jest environment variables</h4>

The following optional Jest environment variables can also be used to configure bktest's behavior.

<table class="Docs__attribute__table">
  <tbody>
    <% TEST_SPLITTING_ENV['optional']['jest'].each do |var| %>
      <tr id="<%= var['name'] %>">
        <th>
          <code><%= var['name'] %> <a class="Docs__attribute__link" href="#<%= var['name'] %>">#</a></code>
          <p class="Docs__attribute__env-var">
            <strong>Default</strong>:<br>
            <code><%= var['default'] || "-" %></code>
          </p>
        </th>
        <td>
          <% var['desc'].each do |d| %>
            <%= render_markdown(text: d) %>
          <% end %>

          <% if var['note'].present? %>
            <section class="callout callout--info">
              <% var['note'].each do |d| %>
                <%= render_markdown(text: d) %>
              <% end %>
            </section>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

<a id="using-bktec-promise-failure"></a>

### Promise failure

To let `bktest` declare that a Buildkite Pipelines job is expected to fail before the job exits, set `BUILDKITE_TEST_ENGINE_PROMISE_FAILURE` to `true`.

When this option is enabled, `bktest` calls [`buildkite-agent job promise-failure`](/docs/agent/cli/reference/job#promising-job-failure) after retries are exhausted and hard test failures remain. Muted test failures do not cause `bktest` to promise failure.

```yaml
steps:
  - label: "RSpec"
    command: bktest run
    parallelism: 10
    env:
      BUILDKITE_TEST_ENGINE_API_ACCESS_TOKEN: YOUR_API_TOKEN
      BUILDKITE_TEST_ENGINE_RESULT_PATH: tmp/rspec-result.json
      BUILDKITE_TEST_ENGINE_SUITE_SLUG: my-suite
      BUILDKITE_TEST_ENGINE_TEST_RUNNER: rspec
      BUILDKITE_TEST_ENGINE_PROMISE_FAILURE: "true"
```
{: codeblock-file="pipeline.yml"}

This helps Buildkite Pipelines move the build to `failing` earlier while the test job continues uploading logs and results. Learn more in [Promise job failure](/docs/pipelines/configure/promise-job-failure).

<a id="using-bktec-update-the-pipeline-step"></a>

### Update the pipeline step

Pipeline step configuration for `bktest run` has moved to [Test splitting](/docs/pipelines/configure/tests/test-splitting#update-the-pipeline-step). To draw tests from a shared pool instead, see [Test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview).

## API rate limits

There is a limit on the number of API requests that bktest can make to the server. This limit is 10,000 requests per minute per Buildkite organization. When this limit is reached, bktest will pause and wait until the next minute is reached before retrying the request. This rate limit is independent of the [REST API rate limits](/docs/apis/rest-api/limits), and only applies to interactions between bktest and the Test Splitting API.

## Dynamic parallelism

Dynamic parallelism documentation has moved to [Test splitting](/docs/pipelines/configure/tests/test-splitting#dynamic-parallelism):

- <a id="dynamic-parallelism-bktec-plan-flags"></a><a id="dynamic-parallelism-bktest-plan-flags"></a>[bktest plan flags](/docs/pipelines/configure/tests/test-splitting#dynamic-parallelism-bktest-plan-flags)
- <a id="dynamic-parallelism-bktec-plan-additional-environment-variables"></a><a id="dynamic-parallelism-bktest-plan-additional-environment-variables"></a>[bktest plan additional environment variables](/docs/pipelines/configure/tests/test-splitting#dynamic-parallelism-bktest-plan-additional-environment-variables)

## Run tests with Test Scheduler

Test Scheduler documentation has moved to [Test splitting with Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) (private preview):

- <a id="run-tests-with-test-scheduler-plan-the-pool-and-start-workers"></a>[Plan the pool and start workers](/docs/pipelines/configure/tests/test-scheduler#plan-the-pool-and-start-workers)
- <a id="run-tests-with-test-scheduler-let-test-scheduler-recommend-the-number-of-jobs"></a>[Let Test Scheduler recommend the number of jobs](/docs/pipelines/configure/tests/test-scheduler#let-test-scheduler-recommend-the-number-of-jobs)
- <a id="run-tests-with-test-scheduler-handle-retries-and-fallback"></a>[Handle retries and fallback](/docs/pipelines/configure/tests/test-scheduler#handle-retries-and-fallback)

## Manual test selection

To run only a list of tests that you choose, instead of the full suite, use manual test selection. bktest passes the list to Test Engine, which splits only the selected tests across your parallel jobs. Learn more in [Manual test selection](/docs/pipelines/configure/tests/bktest/manual-test-selection).
