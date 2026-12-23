# Command step

A command step runs one or more shell commands on one or more agents.

Each command step can run either a shell command like `npm test`, or an executable file, or script like `build.sh`.

A command step can be defined in your pipeline settings, or in your [pipeline.yml](/docs/pipelines/configure/defining-steps) file.

```yml
steps:
  - command: "tests.sh"
```
{: codeblock-file="pipeline.yml"}

To have a set of commands execute sequentially in a single step, use the `command` syntax followed by a `|` symbol:

```yml
steps:
  - command: |
      "tests.sh"
      "echo 'running tests'"
```
{: codeblock-file="pipeline.yml"}

You can also define multiple commands by using the `commands` syntax and starting each new command on a new line:

```yml
steps:
  - commands:
    - "tests.sh"
    - "echo 'running tests'"
```
{: codeblock-file="pipeline.yml"}

When running multiple commands, either defined in a single line (`npm install && tests.sh`) or defined in a list, any failure will prevent subsequent commands from running, and will mark the command step as failed.

The results of running the commands defined in separate command steps are not guaranteed to be available to the subsequent command steps as those steps could be running on a different machine in the [cluster queue](/docs/agent/queues/managing#setting-up-queues).

> 📘 Commands and `PATH`
> The shell command(s) provided for execution must be resolvable through the directories defined within the `PATH` environment variable. When referencing scripts for execution, prefer using a relative path (for example, `./scripts/build.sh`, or `scripts/bin/build-prod`).

## Command step attributes

Required attributes:

<table class="responsive-table responsive-table--single-column-rows" data-attributes data-attributes-required>
  <tr>
    <td><code>command</code></td>
    <td>
      A shell command or an array of commands that must all pass. See the example below the table.<br/>
      <em>Example:</em> <code>"build.sh"</code><br/>
      <em>Alias:</em> <code>commands</code>
    </td>
  </tr>
</table>

```yaml
steps:
  - commands:
      - "npm install && npm test"
      - "extras/moretests.sh"
      - "./build.sh"
```
{: codeblock-file="pipeline.yml"}

> 📘 Pipelines without command steps
> Although the <code>command</code> attribute is required for a command step, some <a href="/docs/pipelines/integrations/plugins/using#adding-a-plugin-to-your-pipeline">plugins</a> work without a command step, so it isn't strictly necessary for your pipeline to have an explicit command step.

Optional attributes:

<table class="responsive-table responsive-table--single-column-rows" data-attributes>
  <tr id="agents">
    <td><code>agents</code></td>
    <td>
      A map of <a href="/docs/agent/cli/reference/start#setting-tags">agent tag</a> keys to values to <a href="/docs/agent/cli/reference/start#agent-targeting">target specific agents</a> for this step.<br/>
      <em>Example:</em> <code>npm: "true"</code><br/>
      <em>Alias:</em> <code>agent_query_rules</code>
    </td>
  </tr>
  <tr>
    <td><code>allow_dependency_failure</code></td>
    <td>
      Whether to continue to run this step if any of the steps named in the <code>depends_on</code> attribute fail.<br/>
      <em>Default:</em> <code>false</code>
    </td>
  </tr>
  <tr>
    <td><code>artifact_paths</code></td>
    <td>
      The <a href="/docs/pipelines/configure/glob-pattern-syntax">glob patterns</a> of <a href="/docs/agent/cli/reference/artifact">artifacts</a> to upload from this step. Specify a string with semicolon-separated paths or an <a href="/docs/pipelines/configure/artifacts#upload-artifacts-with-a-command-step">array of paths</a>.<br/>
      <em>Example:</em> <code>"logs/**/*;coverage/**/*"</code><br/>
      <em>Alias:</em> <code>artifacts</code>
    </td>
  </tr>
  <tr>
    <td><code>branches</code></td>
    <td>
      The <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch pattern</a> defining which branches will include this step in their builds.<br/>
      <em>Example:</em> <code>"main stable/*"</code>
    </td>
  </tr>
  <tr>
    <td><code>cancel_on_build_failing</code></td>
    <td>
      Setting this attribute to <code>true</code> cancels the job as soon as the build is marked as <a href="/docs/pipelines/configure/defining-steps#build-states">failing</a>.<br/>
      <em>Default:</em> <code>"false"</code>
    </td>
  </tr>
  <tr>
    <td><code>checkout</code></td>
    <td>
      A map of git checkout configuration options for this step. See <a href="#checkout-attributes">Checkout attributes</a> for available keys.<br/>
      <em>Example:</em> <code>submodules: false</code>
    </td>
  </tr>
  <tr>
    <td><code>concurrency</code></td>
    <td>
      A map of concurrency settings: <code>limit</code>, <code>group</code>, <code>method</code>, and <code>cancel_in_progress</code>. Controls the <a href="/docs/pipelines/configure/workflows/controlling-concurrency#concurrency-limits">maximum number of jobs</a> allowed to run at the same time. Also accepts an integer with top-level group and method attributes, or <code>null</code> to disable concurrency. See <a href="#concurrency-attributes">Concurrency attributes</a>.
    </td>
  </tr>
  <tr>
    <td><code>concurrency_group</code></td>
    <td>
      Supported top-level alternative to <code>group</code> in the <a href="#concurrency-attributes">concurrency map</a>. Use the map for new configurations.
    </td>
  </tr>
  <tr>
    <td><code>concurrency_method</code></td>
    <td>
      Supported top-level alternative to <code>method</code> in the <a href="#concurrency-attributes">concurrency map</a>. Accepts <code>ordered</code> (the default) or <code>eager</code>. Use the map for new configurations.
    </td>
  </tr>
  <tr>
    <td><code>depends_on</code></td>
    <td>
      A list of step keys that this step depends on. This step will only run after the named steps have completed. See <a href="/docs/pipelines/configure/depends-on">managing step dependencies</a> for more information.<br/>
      <em>Example:</em> <code>"test-suite"</code>
    </td>
  </tr>
  <tr>
    <td><code>env</code></td>
    <td>
      A map of <a href="/docs/pipelines/configure/environment-variables">environment variables</a> for this step.<br/>
      <em>Example:</em> <code>RAILS_ENV: "test"</code>
    </td>
  </tr>
  <tr>
    <td><code>secrets</code></td>
    <td>
      Either an array of <a href="/docs/pipelines/security/secrets/buildkite-secrets">Buildkite secrets</a> or a map of environment variables names to Buildkite secrets for this step.<br/>
      <em>Example:</em> <code>- API_ACCESS_TOKEN</code>
    </td>
  </tr>
  <tr>
    <td><code>if</code></td>
    <td>
      A boolean expression that omits the step when false. See <a href="/docs/pipelines/configure/conditionals">Using conditionals</a> for supported expressions.<br/>
      <em>Example:</em> <code>build.message != "skip me"</code>
    </td>
  </tr>
  <tr>
    <td><code>key</code></td>
    <td>
      A unique string to identify the command step. The value is available in the <code>BUILDKITE_STEP_KEY</code> <a href="/docs/pipelines/configure/environment-variables">environment variable</a>.<br/>
      Keys can not have the same pattern as a UUID (<code>xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</code>).<br/>
      <em>Example:</em> <code>"linter"</code><br/>
      <em>Aliases:</em> <code>identifier</code>, <code>id</code>
    </td>
  </tr>
  <tr id="label">
    <td><code>label</code></td>
    <td>
      The label that will be displayed in the pipeline visualization in Buildkite. Supports emoji.<br/>
      <em>Example:</em> <code>"\:hammer\: Tests" will be rendered as ":hammer: Tests"</code><br/>
      <em>Alias:</em> <code>name</code>
    </td>
  </tr>
  <tr>
    <td><code>matrix</code></td>
    <td>
      An array of values or a map with a <code>setup</code> key and an optional <code>adjustments</code> key. See <a href="#matrix-attributes">Matrix attributes</a> for examples of both forms.
    </td>
  </tr>
  <tr id="parallelism">
    <td><code>parallelism</code></td>
    <td>
      The number of <a href="/docs/pipelines/tutorials/parallel-builds#parallel-jobs">parallel jobs</a> that will be created based on this step.<br/>
      <em>Example:</em> <code>3</code>
    </td>
  </tr>
  <tr id="plugins">
    <td><code>plugins</code></td>
    <td>
      An array of <a href="/docs/pipelines/integrations/plugins">plugins</a> for this step. See <a href="/docs/pipelines/integrations/plugins/using#configuring-plugins">Configuring plugins</a> for examples. For a single plugin, you can also use the <a href="/docs/pipelines/integrations/plugins/using#adding-a-single-plugin"><code>plugin</code></a> attribute.
    </td>
  </tr>
  <tr id="priority">
    <td><code>priority</code></td>
    <td>
      An integer that sets the job's priority. The default is <code>0</code>. See <a href="/docs/pipelines/configure/workflows/job-priority#prioritizing-specific-jobs">Prioritizing specific jobs</a> for an example.
    </td>
  </tr>
  <tr>
    <td><code>retry</code></td>
    <td>
      The conditions for retrying this step.<br/>
      Available types: <code>automatic</code>, <code>manual</code><br/>
      For detailed configuration options, see <a href="/docs/pipelines/configure/retry">Retry</a>.
    </td>
  </tr>
  <tr>
    <td><code>skip</code></td>
    <td>
      Whether to skip this step or not. Passing a string (with a 70-character limit) provides a reason for skipping this command. Passing an empty string is equivalent to <code>false</code>.
      On the modern build page, reveal skipped steps using <strong>Show skipped steps</strong>. In the <strong>Canvas</strong> view, a badge beside the eye icon on the <strong>Show skipped steps</strong> or <strong>Hide skipped steps</strong> control shows the skipped step count. Hover over a skipped step to see the reason, or select a skipped command step to see the reason in the step panel. See <a href="/docs/pipelines/build-page#core-actions-viewing-why-a-step-was-skipped">Viewing why a step was skipped</a>.<br/>
      <em>Example:</em> <code>true</code><br/>
      <em>Example:</em> <code>false</code><br/>
      <em>Example:</em> <code>"My reason"</code>
    </td>
  </tr>
  <tr>
    <td><code>soft_fail</code></td>
    <td>
      Allow specified non-zero exit statuses not to fail the build.
      Can be either <code>true</code> to make all exit statuses soft-fail or an <code>array</code> of allowed soft failure exit statuses with the <code>exit_status</code> attribute. Use <code>exit_status: "*"</code> to allow all non-zero exit statuses not to fail the build.<br/>
      <em>Example:</em> <code>true</code><br/>
      <em>Example:</em><br/>
      <code>- exit_status: 1</code><br/>
      <em>Example:</em><br/>
      <code>- exit_status: "*"</code><br/>
      See <a href="/docs/pipelines/configure/soft-fail">Soft fail</a> for more details.
    </td>
  </tr>
  <tr id="timeout_in_minutes">
    <td><code>timeout_in_minutes</code></td>
    <td>
      <p>The maximum number of minutes a job created from this step is allowed to run. If the job exceeds this time limit, it automatically times out. A job that times out with an exit status of <code>0</code> is marked as <code>passed</code>.</p>
      <p>You can also set <a href="/docs/pipelines/configure/build-timeouts">default and maximum timeouts</a> in the Buildkite UI, or <a href="/docs/pipelines/configure/build-timeouts#command-timeouts-updating-timeouts-during-a-job">update a job's timeout dynamically</a> while it is running.</p>
      <p><em>Example:</em> <code>60</code><br/>
      <em>Alias:</em> <code>timeout</code><br/>
    </td>
</table>

> 📘 Signed pipelines
> When [signed pipelines](/docs/agent/self-hosted/security/signed-pipelines) are enabled, command steps also include a `signature` object with fields such as `value`, `version`, `hashing_algorithm`, and `signed_attributes`. This object is computed by the agent during pipeline upload and is not user-configurable.

## Agent-applied attributes

<%= render_markdown partial: 'pipelines/configure/step_types/agent_applied_attributes' %>

### if_changed

<%= render_markdown partial: 'pipelines/configure/step_types/if_changed_attribute' %>

## Container image attributes

The `image` attribute can be used with either the [Agent Stack for Kubernetes](/docs/agent/self-hosted/agent-stack-k8s) controller to run your [Buildkite agents](/docs/agent), or [Buildkite hosted agents](/docs/agent/buildkite-hosted).

- If you are running your Buildkite agents using the Agent Stack for Kubernetes, you can use the `image` attribute to specify a [container image](/docs/agent/self-hosted/agent-stack-k8s/podspec#podspec-command-and-interpretation-of-arguments-custom-images) for a command step to run its job in.

- If you are using Buildkite hosted agents, support for the `image` attribute is experimental and subject to change.

<table class="responsive-table responsive-table--single-column-rows">
  <tr>
    <td><code>image</code></td>
    <td>
      A fully qualified image reference string. The <a href="/docs/agent/self-hosted/agent-stack-k8s">Agent Stack for Kubernetes</a> controller will configure the <a href="/docs/agent/self-hosted/agent-stack-k8s/podspec#podspec-command-and-interpretation-of-arguments-custom-images">custom image</a> for the <code>command</code> container of this job. The value is available in the <code>BUILDKITE_IMAGE</code> <a href="/docs/pipelines/configure/environment-variables">environment variable</a>.<br/>
      <em>Example:</em> <code>"alpine:latest"</code>
    </td>
  </tr>
</table>

> 🚧
> Support for this `image` attribute is currently experimental.

Example pipeline, showing how build and step level `image` attributes interact:

```yml
image: "ubuntu:22.04" # The default image for the pipeline's build

steps:
  - name: "\:node\: Frontend tests"
    command: |
      cd frontend
      npm ci
      npm test
    image: "node:18" # This step's job uses the node:18 image

  - name: "\:golang\: Backend tests"
    command: |
      cd backend
      go mod download
      go test ./...
    image: "golang:1.21" # This step's job uses the golang:1.21 image

  - name: "\:package\: Package application"
    command: |
      apt-get update && apt-get install -y zip
      zip -r app.zip frontend/ backend/
    # No image specified in this step.
    # Therefore, this step's job uses the pipeline's default ubuntu:22.04 image
```

## Checkout attributes

> 📘 Checkout configuration reference
> For detailed guidance on configuring checkout, including use cases, security considerations, and troubleshooting, see [Git checkout](/docs/pipelines/configure/git-checkout).

The `checkout` block controls the git checkout behavior for a command step. You can set it at the pipeline level as a default for all steps, or override it per step.

```yaml
checkout:
  submodules: false  # pipeline-level default
steps:
  - command: "test.sh"
    checkout:
      depth: 50  # overrides pipeline default for this step
```
{: codeblock-file="pipeline.yml"}

When both a pipeline-level and step-level `checkout` block are present, each key is resolved independently. The step value takes precedence for any key it sets, and the pipeline value is inherited for any key the step leaves unset.

For `flags`, `commit_verification`, and `sparse`, an explicit entry in the step's `env` map takes precedence if it sets the same environment variable. For `skip`, `submodules`, `lfs`, and `depth`, the `checkout` value always takes effect.

> 📘
> The agent's `--no-git-submodules` flag retains a hard veto over `checkout.submodules`. If an agent starts with that flag, it forces `BUILDKITE_GIT_SUBMODULES=false` regardless of the value emitted by the pipeline, and the build log emits a protected-environment-variable notice.

<table class="responsive-table responsive-table--single-column-rows">
  <tr>
    <td><code>skip</code></td>
    <td>
      Whether the agent should skip the git checkout phase entirely for this step. Accepts a boolean (<code>true</code> or <code>false</code>) or the equivalent string (<code>"true"</code> or <code>"false"</code>). Emitted as <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_SKIP_CHECKOUT"><code>BUILDKITE_SKIP_CHECKOUT</code></a>.<br/>
      <em>Example:</em> <code>true</code>
    </td>
  </tr>
  <tr>
    <td><code>submodules</code></td>
    <td>
      Whether the agent should fetch git submodules for this step. Accepts a boolean (<code>true</code> or <code>false</code>) or the equivalent string (<code>"true"</code> or <code>"false"</code>). Emitted as <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_GIT_SUBMODULES"><code>BUILDKITE_GIT_SUBMODULES</code></a>. When omitted at both the pipeline and step level, the agent uses its own default (<code>true</code>).<br/>
      <em>Example:</em> <code>false</code>
    </td>
  </tr>
  <tr>
    <td><code>lfs</code></td>
    <td>
      Whether the agent should download Git LFS objects during checkout. Accepts a boolean (<code>true</code> or <code>false</code>) or the equivalent string (<code>"true"</code> or <code>"false"</code>). Emitted as <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_GIT_LFS_ENABLED"><code>BUILDKITE_GIT_LFS_ENABLED</code></a>. When omitted at both the pipeline and step level, the agent uses its own default (<code>false</code>).<br/>
      <em>Example:</em> <code>true</code>
    </td>
  </tr>
  <tr>
    <td><code>depth</code></td>
    <td>
      A shallow-clone depth as a positive integer. Appends <code>--depth=N</code> to both <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_GIT_CLONE_FLAGS"><code>BUILDKITE_GIT_CLONE_FLAGS</code></a> and <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_GIT_FETCH_FLAGS"><code>BUILDKITE_GIT_FETCH_FLAGS</code></a>.<br/>
      <em>Example:</em> <code>50</code>
    </td>
  </tr>
  <tr>
    <td><code>flags</code></td>
    <td>
      A map of git operation names to flag strings. Each key sets the corresponding <code>BUILDKITE_GIT_*_FLAGS</code> environment variable. When pipeline-level and step-level <code>flags</code> are both present, step-level values win per key and pipeline-level values are inherited for any key the step omits. Valid keys: <code>clone</code>, <code>fetch</code>, <code>checkout</code>, <code>clean</code>.<br/>
      See the <a href="#checkout-attributes-checkout-example">checkout example</a>.
    </td>
  </tr>
  <tr>
    <td><code>sparse</code></td>
    <td>
      A map that enables <a href="https://git-scm.com/docs/git-sparse-checkout">Git sparse checkout</a>. The <code>paths</code> key accepts a string or an array of strings. The agent sets <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_GIT_SPARSE_CHECKOUT_PATHS"><code>BUILDKITE_GIT_SPARSE_CHECKOUT_PATHS</code></a> to these paths. Sparse checkout skips submodules and requires Git 2.26 or later. With older Git versions, the agent falls back to a full checkout. See <a href="/docs/pipelines/configure/git-checkout#sparse-checkout">Sparse checkout</a> for an example.
    </td>
  </tr>
  <tr>
    <td><code>ssh_secret</code></td>
    <td>
      The key of a <a href="/docs/pipelines/security/secrets/buildkite-secrets">Buildkite secret</a> containing an SSH private key to use when cloning the repository. The secret value is fetched at job startup and set as <code>BUILDKITE_GIT_SSH_KEY</code> in the job environment. The agent uses this to configure <code>GIT_SSH_COMMAND</code> for the git checkout.<br/>
      Unlike the other <code>checkout</code> keys, <code>ssh_secret</code> is <strong>step-level only</strong>. It is not inherited from a pipeline-level <code>checkout</code> block, so it must be set on each step that needs it.<br/>
      The value must be a string that starts with a letter and contains only letters, numbers, and underscores. It cannot start with <code>buildkite</code> or <code>bk</code>.<br/>
      <em>Example:</em> <code>DEPLOY_KEY</code>
    </td>
  </tr>
  <tr>
    <td><code>commit_verification</code></td>
    <td>
      <p>Whether the agent should verify that the commit being built exists on the specified branch. For Buildkite agent v4, set the value to <code>strict</code> to fail the job when the agent determines that the commit is not on the branch. Set the value to <code>off</code> to skip verification. An empty value causes job bootstrap to fail.</p>
      <p>For Buildkite agent v3, use v3.136.0 or later for commit verification. In addition to <code>strict</code>, v3 accepts <code>warn</code> to emit a warning without failing the job when the commit is not on the branch. An empty value skips verification. A job-supplied <code>off</code> value uses warning behavior rather than skipping verification.</p>
      <p>If the agent cannot complete the check (for example, due to a shallow clone that cannot be deepened), it warns and continues, even in <code>strict</code> mode. The value is emitted as <a href="/docs/pipelines/configure/environment-variables#BUILDKITE_GIT_COMMIT_VERIFICATION"><code>BUILDKITE_GIT_COMMIT_VERIFICATION</code></a>. When omitted, the agent falls back to its own <code>--git-commit-verification</code> <a href="/docs/agent/self-hosted/configure#configuration-settings">configuration setting</a>. In v4, this setting defaults to <code>strict</code>. Agent v3 does not verify commits by default. In Buildkite agent v4.7.0 or later, the agent configuration setting also accepts <code>fail-closed</code>, which requires verification to succeed. This value isn't available through <code>commit_verification</code>. See <a href="/docs/pipelines/configure/git-checkout#commit-verification-fail-closed-mode">fail-closed mode</a>.</p>
      <p>In <code>strict</code> mode and in v3, the agent skips verification for tag builds, pull request builds, builds where the commit is <code>HEAD</code>, builds with no branch set, and builds using a custom refspec. See the <a href="/docs/pipelines/configure/git-checkout#commit-verification">commit verification limitations</a> before relying on <code>strict</code> mode alone to grant protected-branch privileges.</p>
      <em>Example:</em> <code>strict</code>
    </td>
  </tr>
</table>

### Checkout example

This step combines a shallow clone, custom Git flags, and sparse checkout:

```yaml
steps:
  - command: "test.sh"
    checkout:
      submodules: false
      depth: 50
      flags:
        clone: "--filter=blob:none"
        fetch: "--prune"
      sparse:
        paths:
          - .buildkite/
          - src/
```
{: codeblock-file="pipeline.yml"}

To clone a private repository using an SSH key stored as a Buildkite secret:

```yaml
steps:
  - command: "make build"
    checkout:
      ssh_secret: "DEPLOY_KEY"
```
{: codeblock-file="pipeline.yml"}

## Matrix attributes

To run the same command once for each value, set `matrix` to an array. This example creates two jobs, one for each target platform:

```yaml
steps:
  - label: "{{matrix}} build"
    command: "./build.sh {{matrix}}"
    matrix:
      - "macOS"
      - "Linux"
```
{: codeblock-file="pipeline.yml"}

To combine multiple dimensions or customize specific combinations, set `matrix` to a map with the following attributes:

<table class="responsive-table responsive-table--single-column-rows">
  <tr>
    <td><code>setup</code></td>
    <td>
      A list of dimensions, each containing an array of elements. The job matrix is built by combining all values of each dimension, with the other elements of each dimension.
    </td>
  </tr>
  <tr>
    <td><code>adjustments</code></td>
    <td>
      An array of <code>with</code> keys, each mapping an element to each dimension listed in the <code>array.setup</code>, as well as the attribute to modify for that combination.<br/>
      Currently, only <code>soft_fail</code> and <code>skip</code> can be modified.
    </td>
  </tr>
</table>

```yaml
steps:
- label: "💥 Matrix build with adjustments"
  command: "echo {{matrix.os}} {{matrix.arch}} {{matrix.test}}"
  matrix:
    setup:
      arch:
        - "amd64"
        - "arm64"
      os:
        - "windows"
        - "linux"
      test:
        - "A"
        - "B"
    adjustments:
      - with:
          os: "windows"
          arch: "arm64"
          test: "B"
        soft_fail: true
      - with:
          os: "linux"
          arch: "arm64"
          test: "B"
        skip: true
```
{: codeblock-file="pipeline.yml"}

## Fast-fail running jobs

To automatically cancel any remaining jobs as soon as any job in the build fails (except jobs marked as `soft_fail`), add the `cancel_on_build_failing: true` attribute to your command steps.

When a job fails, the build enters a _failing_ state. Other jobs with `cancel_on_build_failing: true` are automatically canceled, including jobs that are already running and jobs that are still waiting to start. Waiting jobs can include jobs whose dependencies are incomplete or that are blocked by a concurrency limit. After all remaining jobs have finished or been canceled, the build is marked as _failed_ due to the initial job failure.

Jobs can also make the build enter `failing` before they finish by using [promise job failure](/docs/pipelines/configure/promise-job-failure). When a running job declares a promised hard failure, other running jobs with `cancel_on_build_failing: true` can be canceled before the declaring job exits.

## Concurrency attributes

Use the `concurrency` map to set a limit, group name, and scheduling method together:

```yaml
steps:
  - command: "deploy.sh"
    concurrency:
      limit: 1
      group: "my-app/deploy"
      method: ordered
```

The map accepts the following attributes:

Attribute | Description
--------- | -----------
`limit` | The maximum number of jobs allowed to run at the same time. A positive limit requires a nonempty group name. Omitting the limit or setting it to `null` disables concurrency. Zero retains the same behavior as integer `concurrency: 0`; it is not equivalent to `null`.
`group` | The concurrency group name. Jobs with the same name share a group across pipelines in the organization. Accepts a string or `null`.
`method` | The scheduling method: `ordered` (the default) or `eager`. Use `eager` to let ready jobs run without waiting for earlier jobs that are not ready. A value of `null` selects the default method.
`cancel_in_progress` | When `true`, a job waiting for this concurrency group asks Buildkite Pipelines to cancel blocking jobs in the same group, instead of waiting for them to finish naturally. Cancellation is asynchronous and does not guarantee that only the latest job runs. Requires a positive `limit` and a nonempty `group`. Defaults to `false`. See [Canceling jobs in progress](/docs/pipelines/configure/workflows/controlling-concurrency#canceling-jobs-in-progress).
{: class="two-column"}

Set `concurrency: null` to disable concurrency for the step.

### Compatibility with top-level attributes

The integer syntax and top-level `concurrency_group` and `concurrency_method` attributes remain supported. Both syntaxes use the same concurrency groups and scheduling behavior. `cancel_in_progress` has no top-level equivalent, so set it inside the `concurrency` map.

For example, this existing configuration is equivalent to the map above:

```yaml
steps:
  - command: "deploy.sh"
    concurrency: 1
    concurrency_group: "my-app/deploy"
    concurrency_method: ordered
```

When you combine a map with top-level attributes, a nested `group` or `method` takes precedence before server validation. An omitted key inherits the corresponding top-level value. An explicit `null` clears that value instead of inheriting it. For example, `method: null` overrides `concurrency_method: eager` and selects `ordered`. Setting `group: null` with a positive limit is invalid, even if `concurrency_group` is set.

For concurrency group behavior and examples, see [Controlling concurrency](/docs/pipelines/configure/workflows/controlling-concurrency).

## Example

```yml
steps:
  - label: "\:hammer\: Tests"
    commands:
      - "npm install"
      - "npm run tests"
    branches: "main"
    env:
      NODE_ENV: "test"
    agents:
      npm: "true"
      queue: "tests"
    artifact_paths:
      - "logs/**/*"
      - "coverage/**/*"
    parallelism: 5
    timeout_in_minutes: 3
    retry:
      automatic:
        - exit_status: -1
          limit: 2
        - exit_status: 143
          limit: 2
        - exit_status: 255
          limit: 2

  - label: "Visual diff"
    commands:
      - "npm install"
      - "npm run visual-diff"
    cancel_on_build_failing: true
    retry:
      automatic:
        limit: 3

  - label: "Skipped job"
    command: "broken.sh"
    cancel_on_build_failing: true
    skip: "Currently broken and needs to be fixed"

  - wait: ~

  - label: "\:shipit\: Deploy"
    command: "deploy.sh"
    branches: "main"
    concurrency:
      limit: 1
      group: "my-app/deploy"
      method: eager
    retry:
      manual:
        allowed: false
        reason: "Sorry, you can't retry a deployment"

  - wait: ~

  - label: "Smoke test"
    command: "smoke-test.sh"
    soft_fail:
      - exit_status: 1
```
{: codeblock-file="pipeline.yml"}
