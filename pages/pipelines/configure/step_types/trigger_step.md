# Trigger step

A _trigger_ step creates a build on another pipeline.

You can use trigger steps to separate your test and deploy pipelines, or to create build dependencies between pipelines.

Synchronous triggered builds inherit their parent's [maximum build lifetime](/docs/pipelines/configure/maximum-build-lifetime). Asynchronous triggered builds receive a fresh maximum lifetime based on their own creation time and the organization's quota. After a build reaches its maximum lifetime, Buildkite Pipelines rejects retries, unblocks, and pipeline uploads.

Before the parent reaches its maximum lifetime, rebuilding a triggered build retries the parent's trigger job. At or after that lifetime, rebuilding either a synchronous or asynchronous child creates an independent root build with a fresh lifetime. The rebuild does not change the parent or its trigger job. See [rebuild restrictions](/docs/pipelines/configure/maximum-build-lifetime#retry-unblock-and-rebuild-restrictions) for details.

A trigger step can be defined in your pipeline settings, or in your [pipeline.yml](/docs/pipelines/configure/defining-steps) file, by setting the `trigger` attribute to the [slug of the pipeline you want to trigger](#trigger).

```yml
steps:
  - trigger: deploy-pipeline
```
{: codeblock-file="pipeline.yml"}

## Permissions

Builds created by a trigger step inherit ownership details from the parent build. Buildkite Pipelines uses these details to identify a user and determine whether the trigger is allowed.

If a user unblocks a preceding [block step](/docs/pipelines/configure/step-types/block-step) or submits an [input step](/docs/pipelines/configure/step-types/input-step), Pipelines identifies the most recent unblocker or submitter as the creator. Otherwise, Pipelines uses the creator of the parent build.

For parent builds created by GitHub push webhooks, the creator depends on your organization's build creator semantics:

- With strict build creator semantics, Pipelines identifies the authenticated webhook sender through their [connected GitHub account](/docs/pipelines/source-control/github#connecting-buildkite-and-github).
- Without strict build creator semantics, Pipelines first uses the commit author information in the webhook payload to identify a Buildkite user. The commit author's email must match a verified email on the Buildkite account. If no verified email matches, Pipelines tries to identify the webhook sender through their connected GitHub account.

When Pipelines identifies a creator, it checks that user's permissions when a trigger step runs. If Pipelines cannot identify a creator and Teams is enabled, the trigger step can use the shared-team permissions described below.

If you have [Teams](/docs/platform/team-management/permissions) enabled in your organization, *one* of the following conditions must be met:

- The identified user must be a member of your organization and have **Build** permission on every target pipeline.
- The triggering build has no creator and no unblocker, and the source pipeline and the target pipeline share a team with **Build** permission.

If neither condition is true, the build will fail, and builds on subsequent pipelines will not be triggered.

Without strict build creator semantics, adding a verified commit-author email can change authorization from the shared-team fallback to the identified user's permissions. To keep permission checks consistent, give identified commit authors **Build** permission on every target pipeline. With strict build creator semantics, give the authenticated webhook sender this permission. If a user unblocks a preceding block step or submits an input step, give that user this permission. For builds without an identified creator, make sure the source and target pipelines share a team with **Build** permission.

> 📘 Pipeline trigger rules
> A matching [pipeline trigger rule](/docs/pipelines/security/clusters/rules) can allow one pipeline to trigger another without relying on user or team permissions.
> Rules do not provide a separate deny action. Conditions limit when a rule allows a trigger, such as allowing triggers only from webhook-created source builds. Rules can apply to pipelines in the same or different clusters.
> Rules do not prevent users from creating builds or retrying jobs in the source pipeline. Use user and team permissions to control those actions.

### Retrying a trigger step job

When you retry a trigger job, Buildkite Pipelines checks trigger permissions using your identity instead of the original build creator's identity. Pipelines applies the current trigger rules even if the previous attempt failed before it created a build on the target pipeline. If Pipelines can't identify you, the retry fails.

When you select [**Retry failures**](/docs/pipelines/dashboard-walkthrough#build-page-rebuilding-a-build) on the parent build, Pipelines retries eligible command jobs in synchronously triggered builds. Pipelines checks each triggered build separately:

- If a pipeline trigger rule applies, the retry must meet the rule's conditions, even if you have **Build** permission on the target pipeline.
- If no rule applies, you need **Build** permission on the target pipeline by default.

Pipelines skips jobs you don't have permission to retry and retries the other eligible jobs.

## Trigger step attributes

Required attributes:

<table data-attributes data-attributes-required id="trigger">
  <tr>
    <td><code>trigger</code></td>
    <td>
      The slug of the pipeline to create a build. You can find it in the URL of your pipeline, and it corresponds to the name of the pipeline, converted to <a href="https://en.wikipedia.org/wiki/Letter_case#Kebab_case">kebab-case</a>.<br/>
      <em>Example:</em> <code>"another-pipeline"</code>
    </td>
  </tr>
</table>

> 📘 Triggering a non-existent pipeline
> Buildkite Pipelines validates the `trigger` attribute's pipeline slug when the trigger step runs, not when the pipeline is uploaded. Uploading a pipeline with a trigger step that references a non-existent pipeline slug doesn't fail the upload. The other steps in the pipeline still upload and run normally.
> If the target pipeline doesn't exist when the trigger step runs, the trigger step fails, and the build fails as a result. The `async` value doesn't change this behavior. `async` only controls whether the step waits for the triggered build to complete, not whether the triggered pipeline exists. Set `soft_fail: true` on the trigger step to prevent this failure from failing the build.

Optional attributes:

<table data-attributes>
  <tr>
    <td><code>build</code></td>
    <td>
      An optional map of attributes for the triggered build.
      Available attributes: <code>branch</code>, <code>commit</code>, <code>env</code>, <code>message</code>, <code>meta_data</code>
    </td>
  </tr>
  <tr>
    <td><code>label</code></td>
    <td>
      The label that will be displayed in the pipeline visualization in Buildkite. Supports emoji.<br/>
      <em>Example:</em> <code>"\:rocket\: Deploy"</code><br/>
      <em>Alias:</em> <code>name</code>
    </td>
  </tr>
  <tr>
    <td><code>async</code></td>
    <td>
      If set to <code>true</code> the step will immediately continue, regardless of the success of the triggered build. If set to <code>false</code> the step will wait for the triggered build to complete and continue only if the triggered build passed.<br/>
      <p>Note that when <code>async</code> is set to <code>true</code>, as long as the triggered build starts, the original pipeline will show that as successful. The original pipeline does not get updated after subsequent steps or after the triggered build completes.<br/>
      <em>Default:</em> <code>false</code>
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
    <td><code>if</code></td>
    <td>
      A boolean expression that omits the step when false. See <a href="/docs/pipelines/configure/conditionals">Using conditionals</a> for supported expressions.<br/>
      <em>Example:</em> <code>build.message != "skip me"</code>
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
    <td><code>key</code></td>
    <td>
      A unique string to identify the trigger step.<br/>
      Keys can not have the same pattern as a UUID (<code>xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</code>).<br/>
      <em>Example:</em> <code>"trigger-deploy"</code><br/>
      <em>Aliases:</em> <code>identifier</code>, <code>id</code>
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
    <td><code>skip</code></td>
    <td>
      Whether to skip this step or not. Passing a string provides a reason for skipping this command. Passing an empty string is equivalent to <code>false</code>.
      On the modern build page, reveal skipped steps using <strong>Show skipped steps</strong>. In the <strong>Canvas</strong> view, a badge beside the eye icon on the <strong>Show skipped steps</strong> or <strong>Hide skipped steps</strong> control shows the skipped step count. Hover over a skipped step to see the reason, or select a skipped trigger step to see the reason in the step panel. See <a href="/docs/pipelines/build-page#core-actions-viewing-why-a-step-was-skipped">Viewing why a step was skipped</a>.<br/>
      <em>Example:</em> <code>true</code><br/>
      <em>Example:</em> <code>false</code><br/>
      <em>Example:</em> <code>"My reason"</code>
    </td>
  </tr>
  <tr>
    <td><code>soft_fail</code></td>
    <td>
      When <code>true</code>, failure of the triggered build will not cause the triggering build to fail.<br/>
      <em>Default:</em> <code>false</code><br/>
    </td>
  </tr>
  <tr>
    <td><code>parallelism</code></td>
    <td>
      The number of parallel triggered builds to create. When set, Buildkite creates multiple triggered builds from a single trigger step. Each triggered build receives a <code>BUILDKITE_PARALLEL_JOB</code> environment variable (0-based index) and <code>BUILDKITE_PARALLEL_JOB_COUNT</code> (total number of parallel builds).<br/>
      <em>Example:</em> <code>3</code>
    </td>
  </tr>
</table>

Optional `build` attributes:

<table>
  <tr>
    <td><code>message</code></td>
    <td>
      The message for the build. Supports emoji.<br/>
      <em>Default:</em> the label of the trigger step.<br/>
      <em>Example:</em> <code>"Triggered build"</code><br/>
    </td>
  </tr>
  <tr>
    <td><code>commit</code></td>
    <td>
      The commit hash for the build.<br/>
      <em>Default:</em> <code>"HEAD"</code><br/>
      <em>Example:</em> <code>"ca82a6d"</code><br/>
    </td>
  </tr>
  <tr>
    <td><code>branch</code></td>
    <td>
      The branch for the build.<br/>
      <em>Default:</em> The triggered pipeline's default branch.<br/>
      <em>Example:</em> <code>"production"</code><br/>
    </td>
  </tr>
  <tr>
    <td><code>meta_data</code></td>
    <td>
      A map of <a href="/docs/pipelines/configure/build-meta-data">meta-data</a> for the build.<br/>
      <em>Example:</em> <code>release-version: "1.1"</code>
    </td>
  </tr>
  <tr>
    <td><code>env</code></td>
    <td>
      A map of <a href="/docs/pipelines/configure/environment-variables">environment variables</a> for the build.<br/>
      <em>Example:</em> <code>RAILS_ENV: "test"</code>
    </td>
  </tr>
</table>

```yml
- trigger: "data-generator"
  label: "\:package\: Generate data"
  build:
    meta_data:
      release-version: "1.1"
```
{: codeblock-file="pipeline.yml"}

### Example: triggering parallel builds

```yml
steps:
  - trigger: "data-generator"
    label: "\:package\: Generate data"
    parallelism: 3
    build:
      meta_data:
        release-version: "1.1"
```
{: codeblock-file="pipeline.yml"}

This creates three builds on the `data-generator` pipeline, each with a different `BUILDKITE_PARALLEL_JOB` value (0, 1, 2).

## Agent-applied attributes

<%= render_markdown partial: 'pipelines/configure/step_types/agent_applied_attributes' %>

### if_changed

<%= render_markdown partial: 'pipelines/configure/step_types/if_changed_attribute' %>

## Environment variables

You can use [environment variable substitution](/docs/agent/cli/reference/pipeline#environment-variable-substitution) to set attribute values:

```yml
- trigger: "app-deploy"
  label: "\:rocket\: Deploy"
  branches: "main"
  async: true
  build:
    message: "${BUILDKITE_MESSAGE}"
    commit: "${BUILDKITE_COMMIT}"
    branch: "${BUILDKITE_BRANCH}"
```
{: codeblock-file="pipeline.yml"}

To pass through pull request information to the triggered build, pass through the branch and pull request environment variables:

```yml
- trigger: "app-sub-pipeline"
  label: "Sub-pipeline"
  build:
    message: "${BUILDKITE_MESSAGE}"
    commit: "${BUILDKITE_COMMIT}"
    branch: "${BUILDKITE_BRANCH}"
    env:
      BUILDKITE_PULL_REQUEST: "${BUILDKITE_PULL_REQUEST}"
      BUILDKITE_PULL_REQUEST_BASE_BRANCH: "${BUILDKITE_PULL_REQUEST_BASE_BRANCH}"
      BUILDKITE_PULL_REQUEST_REPO: "${BUILDKITE_PULL_REQUEST_REPO}"
```
{: codeblock-file="pipeline.yml"}

> 📘 BUILDKITE_PULL_REQUEST in triggered builds
> If `BUILDKITE_PULL_REQUEST` is set, the agent will check out the corresponding pull request ref (that is, `refs/pull/ID/head`) instead of the branch specified by `BUILDKITE_BRANCH`.
> This behavior is part of the agent's checkout logic, and is intended to support builds from pull requests. However, such behavior may be unexpected in triggered builds where `BUILDKITE_PULL_REQUEST` is passed for reporting purposes only.
> To pass pull request metadata to a triggered build without affecting the code checkout, use a custom environment variable name (for example, `MONOREPO_PULL_REQUEST` instead of `BUILDKITE_PULL_REQUEST`).

To set environment variables on the build created by the trigger step, use the `env` attribute:

```yml
- trigger: "release-binaries"
  label: "\:package\: Release"
  build:
    env:
      RELEASE_STREAM: "${RELEASE_STREAM:-stable}"
```
{: codeblock-file="pipeline.yml"}

## Triggering specific steps in a pipeline

While you cannot trigger only a specific step in a pipeline, you can use [conditionals](/docs/pipelines/configure/conditionals) or [dynamic pipelines](/docs/pipelines/configure/dynamic-pipelines) to achieve a similar effect.

An example using conditionals might look like this:

- Testing for [BUILDKITE_SOURCE](/docs/pipelines/configure/environment-variables) `=='trigger_job'` to find out if the build was triggered by a trigger step
- Testing for [BUILDKITE_TRIGGERED_FROM_BUILD_PIPELINE_SLUG](/docs/pipelines/configure/environment-variables#BUILDKITE_TRIGGERED_FROM_BUILD_PIPELINE_SLUG) to find out which pipeline triggered the build
- Custom [environment variables](#environment-variables) passed to the triggered build

In the target pipeline, to run the command step only if the build was triggered by a specific pipeline, you might use something like this:

```yml
steps:
    - command: ./scripts/tests.sh
      if: build.source == 'trigger_job' && build.env('BUILDKITE_TRIGGERED_FROM_BUILD_PIPELINE_SLUG') == 'the-triggering-pipeline'

```
{: codeblock-file="pipeline.yml"}

If you also want the command step to run when the build was not triggered by the specific pipeline, you might need to do the opposite, and set conditions on the steps that you don't want to run when the build is triggered:

```yml
steps:
    - command: ./scripts/tests.sh
      if: build.source != 'trigger_job'

```
{: codeblock-file="pipeline.yml"}

## Canceling intermediate builds and triggers

When using trigger steps that target pipelines with **Cancel Intermediate Builds** setting enabled, it's important to understand how this feature interacts with triggered builds. If a triggered build is "canceled" due to the **Cancel Intermediate Builds** setting being enabled, such trigger step will be marked as "skipped" in the triggering build.

### Multiple triggered builds for the same pipeline

When multiple pipeline builds (for instance, when multiple builds are running as a result of a single commit) trigger builds in other pipelines, you can enable the **Cancel Intermediate Builds** feature to allow only the newest build to run, thereby reducing unnecessary, duplicated pipeline builds.

For example, assume a scenario with three pipelines—**Pipeline A**, **Pipeline B**, and **Pipeline C**. A commit that runs **Pipeline A** triggers a build on **Pipeline B**. The same commit runs **Pipeline C**, which also triggers a build on **Pipeline B**.

When **Cancel Intermediate Builds**:

- _Is enabled_, the build of **Pipeline B**, run by whichever pipeline it was triggered by _first_, is _canceled_ and the newest triggered **Pipeline B** build would be allowed to run.

- _Is not enabled_, **Pipeline B** will run twice, as it will be triggered by both **Pipeline A** and **Pipeline C** without cancellation.

Regardless of whether or not **Cancel Intermediate Builds** is enabled, if either **Pipeline A** or **Pipeline C** is manually canceled before their triggering steps have occurred, then the **Pipeline B** build triggered by its canceled pipeline will not run, and **Pipeline B** will only run once (triggered by the other, non-canceled pipeline).
