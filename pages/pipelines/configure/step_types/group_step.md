# Group step

A group step can contain various sub-steps, and display them in a single logical group on the Build page.

For example, you can group all of your linting steps or all of your UI test steps to keep the Build page less messy. Sub-groups and nested groups are not supported. A pipeline upload that places a group step inside another group is rejected.

If you need a sense of hierarchy across many groups (for example, when a pipeline generator script in a [dynamic pipeline](/docs/pipelines/configure/dynamic-pipelines) loops over teams and services), use flat sibling groups with a `Category: Subcategory` naming convention in the group label, such as `Backend: Auth Tests` and `Backend: API Tests`. To run a downstream stage after several related groups, give those groups related keys and reference them in an array under [`depends_on`](/docs/pipelines/configure/depends-on).

The group step also helps manage dependencies between a collection of steps, for example, "step X" [`depends_on`](/docs/pipelines/configure/step-types/group-step#group-step-attributes) everything in "group Y".

A group step can be defined in your pipeline settings or your [pipeline.yml](/docs/pipelines/configure/defining-steps) file.

Here is an example of using the group step:

```yml
steps:
  - group: "\:lock_with_ink_pen\: Security Audits"
    key: "audits"
    steps:
      - label: "\:brakeman\: Brakeman"
        command: ".buildkite/steps/brakeman"
      - label: "\:bundleaudit\: Bundle Audit"
        command: ".buildkite/steps/bundleaudit"
      - label: "\:yarn\: Yarn Audit"
        command: ".buildkite/steps/yarn"
      - label: "\:yarn\: Outdated Check"
        command: ".buildkite/steps/outdated"
```
{: codeblock-file="pipeline.yml"}

This is how it's displayed in the UI:

<%= image "job-groups-in-UI.png", width: 1760, height: 436, alt: "Job groups displayed in the Buildkite UI" %>

Only the first 50 jobs within a build header can ever be displayed in the UI, so you might not see all of your groups at all times. However, the jobs are fine and will still show up on the build page.

> 📘 Jobs per upload limit
> A single `pipeline upload` call can create at most 500 jobs by default, including all jobs across every group in that upload. Teams generating large [dynamic pipelines](/docs/pipelines/configure/dynamic-pipelines) often hit this limit. If you need to create more jobs, split the work across multiple uploads or request a higher limit. See [Pipelines limits](/docs/platform/limits#pipelines-limits) for the full set of pipeline-related platform limits.

## Group step attributes

Required attributes:

<table data-attributes>
<tr>
    <td><code>group</code></td>
    <td>
      Name of the group in the UI. In YAML, if you don't want a label, pass a <code>~</code>. Can also be provided in the <code>label</code> or <code>name</code> attribute if <code>null</code> is provided to the <code>group</code> attribute. If multiple are specified, <code>group</code> takes precedence.<br/>
      <em>Type:</em> <code>string</code> or <code>null</code>
    </td>
  </tr>
  <tr>
    <td><code>steps</code></td>
    <td>
      A list of steps in the group; at least 1 step is required. Allowed step types: <a href="/docs/pipelines/configure/step-types/wait-step"><code>wait</code></a>, <a href="/docs/pipelines/configure/step-types/trigger-step"><code>trigger</code></a>, <a href="/docs/pipelines/configure/step-types/command-step"><code>command</code>/<code>commands</code></a>, <a href="/docs/pipelines/configure/step-types/block-step"><code>block</code></a>, <a href="/docs/pipelines/configure/step-types/input-step"><code>input</code></a>.<br/>
      <em>Type:</em> <code>array</code>
    </td>
  </tr>
</table>

Optional attributes:

<table data-attributes>
  <tr>
    <td><code>allow_dependency_failure</code></td>
    <td>
      Whether to continue to run this step if any of the steps named in the <code>depends_on</code> attribute fail.<br/>
      <em>Default:</em> <code>false</code>
    </td>
  </tr>
  <tr>
    <td><code>depends_on</code></td>
    <td>
      A list of step or group keys that this step depends on. This step or group will only run after the named steps have completed. See <a href="/docs/pipelines/configure/depends-on">managing step dependencies</a> for more information.<br/>
      <em>Example:</em> <code>"test-suite"</code>
    </td>
  </tr>
  <tr>
    <td><code>if</code></td>
    <td>
      A boolean expression that omits the step when false. See <a href="/docs/pipelines/configure/conditionals">Using conditionals</a> for supported expressions. When set on a group step, the expression is merged into the <code>if</code> attribute of each step inside the group, rather than applied to the group itself. As a result, the group container is still shown in the Buildkite interface even when every step inside it is omitted by the conditional.<br/>
      <em>Example:</em> <code>build.message != "skip me"</code>
    </td>
  </tr>
  <tr>
    <td><code>key</code></td>
    <td>
      A unique string to identify the step, block, or group.<br/>
      Keys can not have the same pattern as a UUID (<code>xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</code>).<br/>
      When set on a group step, all jobs within the group will include a <code>group_key</code> field in <a href="/docs/apis/rest-api/builds">REST API builds endpoint</a> responses with this value, allowing you to identify which jobs belong to this group.<br/>
      <em>Example:</em> <code>"test-suite"</code><br/>
      <em>Aliases:</em> <code>identifier</code>, <code>id</code>
    </td>
  </tr>
  <tr>
    <td><code>label</code></td>
    <td>
      The label that will be displayed in the pipeline visualization in Buildkite (name of the group in the UI). Supports emoji.<br/>
      <em>Example:</em> <code>"\:hammer\: Tests" will be rendered as ":hammer: Tests"</code><br/>
      <em>Alias:</em> <code>name</code>
    </td>
  </tr>
  <tr>
    <td><code>notify</code></td>
    <td>
      Allows you to <a href="/docs/pipelines/configure/notify">trigger</a> build notifications to different services. You can also choose to conditionally send notifications based on pipeline events.<br/>
      <em>Example:</em> <code>"github_commit_status:"</code><br/>
    </td>
  </tr>
  <tr>
    <td><code>skip</code></td>
    <td>
      Whether to skip this step or not. Passing a string provides a reason for skipping this command. Passing an empty string is equivalent to <code>false</code>. When set on a group step, the value is merged into the <code>skip</code> attribute of each step inside the group, rather than applied to the group itself. As a result, the group container is still shown in the Buildkite interface even when every step inside it is skipped.<br/>
      On the modern build page, reveal skipped steps using <strong>Show skipped steps</strong>. In the <strong>Canvas</strong> view, a badge beside the eye icon on the <strong>Show skipped steps</strong> or <strong>Hide skipped steps</strong> control shows the skipped step count. Hover over a skipped step inside the group to see the reason. Select a skipped command or trigger step to see the reason in the step panel. See <a href="/docs/pipelines/build-page#core-actions-viewing-why-a-step-was-skipped">Viewing why a step was skipped</a>.<br/>
      <em>Example:</em> <code>true</code><br/>
      <em>Example:</em> <code>false</code><br/>
      <em>Example:</em> <code>"My reason"</code>
    </td>
  </tr>
</table>

## Concurrency in groups

The `concurrency` attribute is not a group step attribute. To limit how many jobs can run in parallel for work inside a group, set a concurrency map on the [command steps](/docs/pipelines/configure/step-types/command-step#concurrency-attributes) within the group, not on the group step itself. The supported top-level alternatives, `concurrency_group` and `concurrency_method`, also apply only to command steps. See [Controlling concurrency](/docs/pipelines/configure/workflows/controlling-concurrency) for details.

For example, to limit each service deploy in a group to one concurrent job:

```yaml
steps:
  - group: "\:rocket\: Deploy"
    key: "deploy"
    depends_on: "tests"
    steps:
      - label: "Deploy auth"
        command: "make deploy-auth"
        concurrency:
          limit: 1
          group: "deploy/auth"
      - label: "Deploy payments"
        command: "make deploy-payments"
        concurrency:
          limit: 1
          group: "deploy/payments"
```
{: codeblock-file="pipeline.yml"}

In the example above, `deploy/auth` and `deploy/payments` are separate concurrency groups, so the auth and payments deploys can run in parallel, but two auth deploys from different builds cannot.

## Agent-applied attributes

<%= render_markdown partial: 'pipelines/configure/step_types/agent_applied_attributes' %>

### if_changed

<%= render_markdown partial: 'pipelines/configure/step_types/if_changed_attribute' %>

## Parallel groups

Adding a group step to a pipeline switches the entire build to _directed acyclic graph_ (DAG) scheduling, which you can view through the **DAG** tab on the build page. Instead of running steps in the order they're listed in `pipeline.yml` (with `wait` steps as barriers), Buildkite schedules each step as soon as its [explicit](/docs/pipelines/configure/depends-on#defining-explicit-dependencies) and [implicit](/docs/pipelines/configure/depends-on#implicit-dependencies-with-wait-and-block) dependencies are satisfied. This is why consecutive group steps run in parallel.

> 🚧 Adding a group can reorder existing steps
> Because a group step puts the whole build into DAG scheduling, adding one to an existing pipeline can change the order in which other steps run. If your pipeline relies on the listed order of steps without `wait` or `depends_on` between them, add explicit dependencies before introducing a group step.

If you put two or more group steps in a YAML config file consecutively, they will run in parallel. For example:

```yml
# 1.sh and 3.sh will start at the same time.
# 2.sh will start when 1.sh finishes, and 4.sh will start
# when 3.sh finishes.
steps:
  - group: "first"
    steps:
      - command: "1.sh"
      - wait
      - command: "2.sh"
  - group: "second"
    steps:
      - command: "3.sh"
      - wait
      - command: "4.sh"
```
{: codeblock-file="pipeline.yml"}

Running jobs in parallel has some limitations:

<!-- vale off -->
* Parallel groups will be displayed ungrouped if the build's jobs are truncated because Buildkite doesn't currently store or calculate any information about the number of jobs in a non-parallel group.
* If a parallel step exists within a group, parallel jobs are treated as regular jobs within a step group - so you can't have parallel groups within step groups. So, for example, a `group` that contains two `steps` each with `parallel: 4` will display eight jobs in it, with no visual indication that those eight jobs are two parallel steps.

<!-- vale on -->

* If a parallel job group is within a named group, the groups are handled as though the parallel group isn't there.
* It's impossible to have a parallel job with only some of the jobs within a group, as they're all created on the same YAML step entry.

## Using wait steps in job groups

You can have [wait steps](/docs/pipelines/configure/step-types/wait-step) in a group. Such steps operate independently of other groups. For example, both groups will operate independently here, meaning `d.sh` won't wait on `a.sh` to finish. Note also that wait steps are counted in the group step total, so both `Group01` and `Group02` contain 3 steps.

```yml
steps:
  - group: "Group01"
    depends_on: "tests"
    steps:
      - command: "a.sh"
      - wait
      - command: "b.sh"

  - group: "Group02"
    depends_on: "tests"
    id: "toast"
    steps:
      - command: "c.sh"
      - wait
      - command: "d.sh"

  - command: "yay.sh"
    depends_on: "toast"
```
{: codeblock-file="pipeline.yml"}

## Group merging

If you upload a pipeline that has a `group` or `label` that matches the group of the step that uploaded it, those groups will be merged together in the Buildkite UI.

For merging to happen, all of the following must be true:

* The step that runs `buildkite-agent pipeline upload` is itself inside a group step.
* The first step in the uploaded pipeline is a group step.
* The `group` or `label` on the uploaded group matches the `group` or `label` of the group containing the upload step.

If any of these conditions are not met, the uploaded group is added as a separate group in the Buildkite interface, even when its label matches an existing group.

Note that inside a single pipeline, groups with the same `group` or `label` will not be merged in the Buildkite UI. The same applies when multiple separate `pipeline upload` calls each create a group with the same name. Each upload produces its own group, and the UI shows two distinct groups with the same label. To avoid this in dynamic pipelines that run several uploads, give each generator's groups a distinct label, or consolidate the steps into a single upload.

> 📘 You can't define the same key twice
> Trying to create different groups or steps with the same `key` attribute will result in an error.

For example, you have a YAML file:

```yml
steps:
  - group: "Setup"
    steps:
      - commands:
        - "buildkite-agent pipeline upload"
        - echo "start"
```
{: codeblock-file="pipeline.yml"}

And this YAML file uploads a pipeline that has a group with the same name:

```yml
steps:
  - group: "Setup"
    steps:
      - command: "docker build"
```
{: codeblock-file="pipeline.yml"}

These groups will be merged into one in the UI, and the `docker build` step will be added to the existing group.

Similarly, if you have a YAML file:

```yml
steps:
  - group: ~
    label: "Setup"
    steps:
      - commands:
        - "buildkite-agent pipeline upload"
        - echo "start"
```
{: codeblock-file="pipeline.yml"}

And this YAML file uploads a pipeline that has a group with the same label:

```yml
steps:
  - group: ~
    label: "Setup"
    steps:
      - command: echo "proceed"
```
{: codeblock-file="pipeline.yml"}

These groups will be merged into one in the UI, and the `echo "proceed"` step will be added to the existing group.

### When merging does not happen

Uploaded steps don't inherit the group of the job that runs `buildkite-agent pipeline upload`. For example, suppose the job in `Setup` uploads this pipeline instead:

```yaml
steps:
  - command: echo "proceed"
```
{: codeblock-file="pipeline.yml"}

Buildkite Pipelines adds `echo "proceed"` as a top-level step outside `Setup`. To include it in `Setup`, start the uploaded pipeline with a matching `group: "Setup"` step and put the command in that group's `steps` array.

Groups also stay separate when the upload command runs outside a group:

```yml
steps:
  - command: "buildkite-agent pipeline upload"
```
{: codeblock-file="pipeline.yml"}

If the uploaded pipeline contains a group with the same label as an existing group on the build, merging does not happen, because the upload step is not itself inside a group:

```yml
steps:
  - group: "Setup"
    steps:
      - command: "docker build"
```
{: codeblock-file="pipeline.yml"}

The uploaded `Setup` group is shown as a separate group in the Buildkite interface, even when another `Setup` group already exists on the build. To merge the groups, move the upload command into a group step with the matching label.

## Example

<a class="Docs__example-repo" href="https://github.com/buildkite/group-step-example">
 <span class="icon">:buildkite:</span>
  <span class="detail">
    <strong>Group steps</strong>
     <span class="description">An example of how to group steps in a pipeline</span>
    <span class="repo">github.com/buildkite/group-step-example</span>
  </span>
</a>
