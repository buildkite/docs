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

Once you have [installed the bktest binary](#installation) and it is executable in your pipeline, you'll need to [configure some additional environment variables](#using-bktest-configure-environment-variables) for bktest to function. You can then [update your pipeline step](#using-bktest-update-the-pipeline-step) to call `bktest run` instead of calling RSpec to run your tests.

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

bktest v3 uses [selector-based test splitting](https://github.com/buildkite/bktest#selector-based-test-splitting) by default for every supported test runner. A selector identifies a unit of work that a test runner can execute. Buildkite Test Engine matches each selector to historical test executions and uses their durations to balance work across parallel jobs. The [bktest documentation](https://github.com/buildkite/bktest#runner-guides) explains how bktest discovers the selector for each runner.

bktest v2 (released as `bktec`) continues to use file-based test splitting. Before upgrading, see [Migrating from v2 to v3](https://github.com/buildkite/bktest/blob/main/docs/migrating-to-v3.md) for collector version recommendations, location-prefix implications, Go and custom runner requirements, and behavior when selector history is unavailable.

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

With the environment variables configured, you can now update your pipeline step to run bktest instead of running RSpec or Jest directly. The following example pipeline step partitions an RSpec test suite across 10 jobs and uses the built-in `bktest` upload:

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

## API rate limits

There is a limit on the number of API requests that bktest can make to the server. This limit is 10,000 requests per minute per Buildkite organization. When this limit is reached, bktest will pause and wait until the next minute is reached before retrying the request. This rate limit is independent of the [REST API rate limits](/docs/apis/rest-api/limits), and only applies to interactions between bktest and the Test Splitting API.

## Dynamic parallelism

Instead of setting a fixed `parallelism` value in the pipeline step, you can let the CLI (v2.0.0 or later) choose a value based on a target time for the test run. This is useful when feature branch builds run only the tests relevant to the changes.

Run `bktest plan` (`bktec plan` before v3.6.0) with the [`--max-parallelism` and `--target-time` flags](#dynamic-parallelism-bktest-plan-flags). The CLI generates a test plan and estimates the `parallelism` needed to meet the target time. The CLI then [uploads a dynamic pipeline](/docs/agent/cli/reference/pipeline) using the specified pipeline template.

In the following example, the `test-selection.sh` script is assumed to generate a list of test files, one per line, relevant to the changes in a feature branch.

```
steps:
  - name: "Test selection"
    command: test-selection.sh > selected-files.txt

  - wait: ~

  - name: "Dynamic pipeline"
    key: "dynamic-pipeline"
    command: bktest plan --max-parallelism 10 --target-time 2m --files selected-files.txt --pipeline-upload .buildkite/dynamic-pipeline-template.yml
```
{: codeblock-file="pipeline.yml"}

In this example pipeline, bktest uploads a dynamic pipeline using `.buildkite/dynamic-pipeline-template.yml` by invoking `buildkite agent pipeline upload`. Learn more about the [bktest plan additional environment variables](#dynamic-parallelism-bktest-plan-additional-environment-variables) generated during pipeline uploads.

These variables can be used in the template file provided to the `--pipeline-upload` flag, where you can use [environment variable substitution](/docs/agent/cli/reference/pipeline#environment-variable-substitution) to obtain their values.

```
steps:
- command: "bktest run --plan-identifier ${BUILDKITE_TEST_ENGINE_PLAN_IDENTIFIER}"
  name: "bktest run"
  depends_on: "dynamic-pipeline"
  parallelism: ${BUILDKITE_TEST_ENGINE_PARALLELISM}
```
{: codeblock-file=".buildkite/dynamic-pipeline-template.yml"}

<a id="dynamic-parallelism-bktec-plan-flags"></a>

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

<a id="dynamic-parallelism-bktec-plan-additional-environment-variables"></a>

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

## Run tests with Test Scheduler

With `bktest run`, each parallel job gets a fixed share of the tests. With `bktest pool run`, all jobs in the step draw work from a shared Test Scheduler pool. Each job takes a batch of tests, called a _lease_, and requests more work as it finishes. This lets faster jobs pick up more tests instead of waiting for slower jobs to finish their share.

> 📘 Private preview feature
> Test Scheduler is in private preview and must be enabled for your Buildkite organization. To request access, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

For most pipelines, use `bktest pool run`. Supported runners are RSpec, pytest, Jest, Playwright, and Vitest. Vitest requires `bktest` v3.9.0 or later. If you use another runner or need to manage your own test orchestration, use the [Test Scheduler REST API](/docs/apis/rest-api/test-engine/test-scheduler) directly.

Choose how each worker runs its leases:

- **Persistent runner**: Pass the runner command after `--` to start one process per job and reuse it for every lease. Use `buildkite-rspec` from the [Ruby test collector](/docs/pipelines/configure/tests/test-collection/ruby-collectors#rspec-collector) or `buildkite-pytest` from the [Python test collector](/docs/pipelines/configure/tests/test-collection/python-collectors#pytest-collector). The collector uploads results, not bktest.
- **Native runner**: Omit the command after `--` to start a new test command for each lease. Jest, Playwright, pytest, and Vitest support this mode. Configure the test command, result path, and [result uploads](#using-bktest-configure-result-uploads) as you would for `bktest run`.

### Plan the pool and start workers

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

For this example, install the [persistent RSpec runner and configure its test collector](https://github.com/buildkite/bktest/blob/v3.7.0/docs/rspec.md#run-tests-in-one-rspec-process-with-bktec-pool-run).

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

For complete pipelines that use the [Tests Buildkite plugin](#installation-buildkite-plugin) to install bktest, see the [Test Scheduler pool examples](https://github.com/buildkite/bktest-examples#choose-an-example) for each supported runner. When you use the plugin, unset `BUILDKITE_TEST_ENGINE_API_ACCESS_TOKEN` in the planning and worker jobs. Test Scheduler requests need a token with job identity claims. bktest requests this token through OIDC, but the token that the plugin sets lacks these claims.

### Let Test Scheduler recommend the number of jobs

To use recommended parallelism instead of a fixed job count, add `--max-parallelism 10 --target-time 2m` to `bktest pool plan` and set `parallelism: ${BUILDKITE_TEST_ENGINE_PARALLELISM}` in the worker template. `--max-parallelism` caps the recommendation. `--target-time` is optional and sets a target duration. An empty plan recommends zero jobs.

With a fixed job count, a worker can finish without running any tests when the other workers have already leased every test in the pool. The log for that worker reports zero attempts. Recommended parallelism usually avoids this by starting only as many jobs as the pool needs.

### Handle retries and fallback

Set `--local-retry-count` on `pool run` to retry failed tests on the same worker before reporting the result. Local retries skip muted tests. Set `--pool-retry-count` on `pool plan` to let Test Scheduler retry the entire failed or errored entry, usually a test file. Any worker can pick up that retry.

If planning falls back, `pool plan` passes an empty pool ID and sets `BUILDKITE_TEST_ENGINE_POOL_FALLBACK=true`. Workers then split locally discovered tests across the parallel jobs without contacting Test Scheduler. Before leasing starts, a worker can also fall back to a local split if Test Scheduler is unavailable. Not all pool errors trigger fallback. It can't switch to a local split after leasing starts. Local fallback applies neither test selection nor muting.

For runner setup and the full set of options, see the [bktest pool run guide](https://github.com/buildkite/bktest/blob/v3.7.0/docs/pool-run.md).

## Manual test selection

To run only a list of tests that you choose, instead of the full suite, use manual test selection. bktest passes the list to Test Engine, which splits only the selected tests across your parallel jobs. Learn more in [Manual test selection](/docs/pipelines/configure/tests/bktest/manual-test-selection).
