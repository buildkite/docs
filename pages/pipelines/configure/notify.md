# Notify

The `notify` attribute allows you to trigger build notifications to different services. You can also choose to conditionally send notifications based on pipeline events like build state.

Add notifications to your pipeline with the `notify` attribute. This sits at the same level as `steps` in your pipeline YAML.

For example, to send a notification email every time a build is created:

```yaml
steps:
  - command: "tests.sh"

notify:
  - email: "dev@acmeinc.com"
```
{: codeblock-file="pipeline.yml"}

Available notification types:

- [Basecamp](#basecamp-campfire-message): Post a message to a Basecamp Campfire. Requires a Basecamp Chatbot to be configured in your Basecamp organization.
- [Email](#email): Send an email to the specified email address.
- [GitHub commit status](#github-commit-status): Create a GitHub commit status.
- [GitHub check](#github-check): Create a GitHub check status.
- [Origin check](#origin-check): Create an Origin check.
- [PagerDuty](#pagerduty-change-events)
- [Slack](#slack-channel-and-direct-messages): Post a message to the specified Slack channel. Requires the [Slack Workspace](/docs/pipelines/integrations/notifications/slack-workspace) notification service (recommended) or one or more legacy Slack notification services to be configured for your Buildkite organization.
- [Webhooks](#webhooks): Send a notification to the specified webhook URL.

These types of notifications are available at the following levels.

<table>
<thead>
  <tr><th>Build</th><th>Step</th></tr>
</thead>
<tbody>
  <tr>
    <td>Basecamp</td>
    <td>Basecamp</td>
  </tr>
  <tr>
    <td>Email</td>
    <td></td>
  </tr>
  <tr>
    <td>GitHub commit status</td>
    <td>GitHub commit status</td>
  </tr>
  <tr>
    <td>GitHub check</td>
    <td>GitHub check</td>
  </tr>
  <tr>
    <td>Origin check</td>
    <td>Origin check</td>
  </tr>
  <tr>
    <td>PagerDuty</td>
    <td></td>
  </tr>
  <tr>
    <td>Slack</td>
    <td>Slack</td>
  </tr>
  <tr>
    <td>Webhook</td>
    <td></td>
  </tr>
</table>

Builds canceled after reaching their [maximum lifetime](/docs/pipelines/configure/maximum-build-lifetime) follow the normal notification flow, including configured webhooks, Slack messages, emails, provider statuses and checks, and notification-service updates. These builds have the `canceled` state and the `maximum_lifetime_reached` cancellation reason.

Overdue blocked builds can finish as passed or failed without being canceled. Buildkite Pipelines does not send customer notifications or notification-service updates for these transitions. Internal build-finished events, the Buildkite interface, metrics, and trigger propagation still receive the final state.

## Conditional notifications

Use the `if` attribute to send a notification only when a condition is true. For example, this pipeline sends an email only when the build passes:

```yaml
steps:
  - command: "tests.sh"

notify:
  - email: "dev@example.com"
    if: build.state == "passed"
```
{: codeblock-file="pipeline.yml"}

The examples on this page omit the outer quotes for comparisons like `if: build.state == "passed"`. Writing `if: "build.state == 'passed'"` has the same effect. YAML removes the outer quotes. Buildkite Pipelines accepts either single or double quotes around `passed`.

If the expression starts with `!`, quote the entire expression so YAML doesn't interpret it as a tag. See [Conditionals in steps](/docs/pipelines/configure/conditionals#conditionals-in-steps).

> 📘
> `build.state` conditionals cannot be used on step-level notifications as a step cannot know the state of the entire build.

See [Supported variables](/docs/pipelines/configure/conditionals#variable-and-syntax-reference-variables) for more conditional variables that can be used in the `if` attribute.

### Step-level conditional notifications

You can use conditional notifications at the step level to send notifications only when specific step outcomes occur. This is useful for immediate notifications when individual steps complete:

```yaml
steps:
  - command: "important-validation.sh"
    notify:
      - slack:
          channels: ["#engineering"]
          message: "Critical validation failed, please fix."
        if: step.outcome == "hard_failed"
```
{: codeblock-file="pipeline.yml"}

See [Supported variables](/docs/pipelines/configure/conditionals#variable-and-syntax-reference-variables) for more conditional variables that can be used in the `if` attribute.

> 🚧
> To trigger conditional notifications to a Slack channel, you must first configure the [Slack Workspace](/docs/pipelines/integrations/notifications/slack-workspace) notification service for your Buildkite organization.

## Basecamp Campfire message

To send notifications to a Basecamp Campfire, you'll need to set up a chatbot in Basecamp as well as adding the notification to your `pipeline.yml` file. Basecamp admin permission is required to set up your chatbot.

> 🚧
> Campfire messages can only be sent using Basecamp 3.

1. Add a [chatbot](https://m.signalvnoise.com/new-in-basecamp-3-chatbots/) to the Basecamp project or team that you'll be sending notifications to.
1. Set up your chatbot with a name and an optional URL. If you'd like to include an image, you can find the Buildkite logo in our [Brand assets](https://buildkite.com/brand-assets).
1. On the next page of the chatbot setup, copy the URL that Basecamp provides in the `curl` code snippet.
1. Add a Basecamp notification to your pipeline using the `basecamp_campfire` attribute of the `notify` YAML block and the URL copied from your Basecamp chatbot:

```yaml
steps:
  - command: "tests.sh"

notify:
  - basecamp_campfire: "https://3.basecamp.com/1234567/integrations/qwertyuiop/buckets/1234567/chats/1234567/lines"
```
{: codeblock-file="pipeline.yml"}

You can also add Basecamp notifications at the step level:

```yaml
steps:
  - label: "Example Test"
    command: "tests.sh"
    notify:
      - basecamp_campfire: "https://3.basecamp.com/1234567/integrations/qwertyuiop/buckets/1234567/chats/1234567/lines"
```
{: codeblock-file="pipeline.yml"}

The `basecamp_campfire` attribute accepts a single URL as a string.

Build-level Basecamp notifications happen at the following [events](/docs/apis/webhooks/pipelines#events), unless you restrict them using [conditionals](/docs/pipelines/configure/notify#conditional-notifications):

- `build created`
- `build started`
- `build blocked`
- `build finished`
- `build skipped`

Step-level Basecamp notifications happen at the following [events](/docs/apis/webhooks/pipelines#events):

- `step.finished`
- `step.failing`

## Email

Add an email notification to your pipeline using the `email` attribute of the `notify` YAML block:

```yaml
notify:
  - email: "dev@acmeinc.com"
```
{: codeblock-file="pipeline.yml"}

You can only send email notifications on entire pipeline [events](/docs/apis/webhooks/pipelines#events), specifically upon `build.failing` and `build.finished`.

If a running job uses [promise job failure](/docs/pipelines/configure/promise-job-failure) and the promised exit status counts as a hard failure, `build.failing` notifications can be sent before that job exits.

Restrict notifications to finished builds by adding a [conditional](#conditional-notifications):

```yaml
notify:
  - email: "dev@acmeinc.com"
    if: build.state != "failing"
```
{: codeblock-file="pipeline.yml"}


The `email` attribute accepts a single email address as a string. To send notifications to more than one address, add each address as a separate email notification attribute:

```yaml
steps:
  - command: "tests.sh"

notify:
  - email: "dev@acmeinc.com"
  - email: "sre@acmeinc.com"
  - email: "qa@acmeinc.com"
```
{: codeblock-file="pipeline.yml"}

> 📘 Email notification behavior
> Email notifications configured with the `email` attribute in `notify` always go to the specified address and are not affected by per-user build notification preferences or suppression. User build notification emails—the automatic emails sent to users based on their pipeline subscription preferences—are a separate mechanism. Buildkite may pause user build notification emails for a given address to prevent repeated delivery failures. Users can check their [**Email Settings**](https://buildkite.com/user/emails) page to see if their build notification emails have been paused and resume them from there. Changes to default email settings may take up to two hours to take effect.

## GitHub commit status

Pipelines using [a GitHub repository](/docs/pipelines/source-control/github) have built-in [GitHub commit status](https://docs.github.com/en/rest/commits/statuses) integration. However, you can add custom commit statuses using notifications.

GitHub commit statuses appear as simple pass/fail indicators on commits and pull requests. For more advanced features like detailed output and annotations, consider using a [GitHub check](#github-check) instead.

> 📘 Requirements
> GitHub notifications require a full 40-character commit SHA. Builds with short commit SHA values or `HEAD` references will not trigger notifications until the commit SHA is resolved.
> For more information on customizing commit statuses, see [Customizing commit statuses](/docs/pipelines/source-control/github#customizing-commit-statuses) in the GitHub integration documentation.

Add a GitHub commit status notification to your pipeline using the `github_commit_status` attribute of the `notify` YAML block:

```yaml
steps:
  - command: "tests.sh"

notify:
  - github_commit_status:
      context: "buildkite/test"
```
{: codeblock-file="pipeline.yml"}

You can also add GitHub commit status notifications at the step level:

```yaml
steps:
  - label: "Tests"
    command: "tests.sh"
    notify:
      - github_commit_status:
          context: "buildkite/tests"
```
{: codeblock-file="pipeline.yml"}

### GitHub commit status attributes

The `github_commit_status` attribute supports the following options:

- `context`: A string label to differentiate this status from other statuses. Defaults to `buildkite/[pipeline-slug]` for build-level notifications. For step-level notifications, the context is automatically generated based on the step.

- `blocked_builds_as_pending`: A boolean value that determines how blocked builds are reported. When `true`, blocked builds are reported as "pending". When `false`, blocked builds are reported as "success". Defaults to `false`. This option is only available for build-level notifications.

To report blocked builds as pending:

```yaml
notify:
  - github_commit_status:
      context: "buildkite/deploy"
      blocked_builds_as_pending: true

steps:
  - command: "tests.sh"
  - block: "Deploy to production"
  - command: "deploy.sh"
```
{: codeblock-file="pipeline.yml"}

Build-level GitHub commit status notifications happen at the following [events](/docs/apis/webhooks/pipelines#events), unless you restrict them using [conditionals](/docs/pipelines/configure/notify#conditional-notifications):

- `build.failing`
- `build.finished`

Step-level GitHub commit status notifications happen at the following [events](/docs/apis/webhooks/pipelines#events):

- `step.failing`
- `step.finished`

### Report only failures and recoveries

If your builds pass most of the time, you can reduce the number of commit statuses Buildkite Pipelines sends to GitHub by only reporting failed builds and the first passing build after a failure. This can help if you're reaching [GitHub API rate limits](/docs/pipelines/source-control/github#github-api-rate-limits).

```yaml
notify:
  - github_commit_status:
      context: "ci/tests"
    if: build.state == "failed" || pipeline.started_passing
```
{: codeblock-file="pipeline.yml"}

`pipeline.started_passing` works with build-level `github_commit_status` notifications, whether the `notify` attribute is defined in your pipeline settings or in an uploaded pipeline.

With this conditional:

- A failed build reports a `failure` status.
- The first passing build after a failed build on the same branch reports a `success` status. A build waiting on a [block step](/docs/pipelines/configure/step-types/block-step) counts as passing if its `blocked_state` is `passed` or isn't set.
- A build waiting on a block step with `blocked_state: failed` reports no status, because its `build.state` is `blocked`, not `failed`.
- Other passing builds report no status.
- A canceled build reports no status.
- No `pending` status is reported while a build is running.
- A job that fails and then passes using [automatic retries](/docs/pipelines/configure/retry#retry-attributes-automatic-retry-attributes) doesn't cause a `failure` status, because the build doesn't fail. The build is treated like any other passing build.

> 🚧 Required status checks
> If the status `context` is a [required status check](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging) in GitHub, pull requests can't be merged until that status is reported. Because this conditional doesn't report a status for most passing builds, don't use it for a required status check.

To avoid also sending automatic statuses, select **Pipelines** > your pipeline > **Settings** > **GitHub**, and turn off **Update commit statuses**. This also stops the statuses created by **Create a status for each job**. See [Customizing commit statuses](/docs/pipelines/source-control/github#customizing-commit-statuses).

> 🚧 Recovering a failed commit
> `pipeline.started_passing` is a transition between builds, not a per-job retry flag. It's true only when a build passes and the most recent earlier build in the same pipeline and branch that passed or failed is a failed one. For this comparison, blocked builds count as passed or failed according to their `blocked_state`, which defaults to `passed`. Canceled builds, running builds, and builds blocked with `blocked_state: running` are ignored. A commit's `failure` status is only replaced when a build for that commit passes and meets this condition.
> A build's own earlier failure isn't part of this comparison. If you retry failed jobs until a build passes, and the previous build on the branch passed, the commit keeps its `failure` status. A **Rebuild** after that retry also keeps the `failure` status, because the retried build now counts as the previous passing build.
> To recover a failed commit, **Rebuild** the failed build instead of retrying its jobs, and do it before another build on the same branch passes.

Using `if: build.state != "passed"` on its own isn't recommended. It doesn't report builds in the `passed` state, so a commit that fails and later passes keeps a `failure` or `pending` status. If the `notify` attribute is defined in your pipeline settings, it also reports `pending` whenever a build starts, so it doesn't reduce API usage much.

## GitHub check

> 📘 Requirements
> GitHub checks require the GitHub App integration. If you're using OAuth-based GitHub integration, use [GitHub commit status](#github-commit-status) notifications instead.
> GitHub notifications require a full 40-character commit SHA. Builds with short commit SHA values or `HEAD` references will not trigger notifications until the commit SHA is resolved.

Create a [GitHub check](https://docs.github.com/en/rest/checks) to provide detailed feedback on builds and steps with rich formatting, annotations, and summaries. This requires that the pipeline is configured to use [a GitHub repository](/docs/pipelines/source-control/github) with the GitHub App integration.

GitHub checks provide richer status information than commit statuses, including the ability to display detailed output, annotations, and custom formatting. Unlike commit statuses, GitHub checks can show step-by-step progress, include formatted text and links, and provide inline code annotations.

> 📘 Skipped builds
> The commit status API only supports `pending`, `success`, `failure`, and `error`. Automatic commit statuses and [`github_commit_status`](#github-commit-status) report [skipped builds](/docs/pipelines/configure/skipping#skip-queued-intermediate-builds) as failed. `github_check` reports them as `neutral`. If you use `github_check` for status reporting, disable **Update commit statuses** in your pipeline's GitHub settings. Automatic updates still use the commit status API.

Add a GitHub check notification to your pipeline using the `github_check` attribute of the `notify` YAML block:

```yaml
steps:
  - command: "tests.sh"

notify:
  - github_check:
      name: "Test Suite"
```
{: codeblock-file="pipeline.yml"}

You can also add GitHub check notifications at the step level:

```yaml
steps:
  - label: "Tests"
    command: "tests.sh"
    notify:
      - github_check:
          name: "Unit Tests"
          output:
            title: "Test Results"
            summary: "Detailed test execution summary"
```
{: codeblock-file="pipeline.yml"}

### GitHub check attributes

The `github_check` attribute supports the following options:

- `name`: The name of the check. Defaults to the pipeline name for build-level notifications, or auto-generated based on the step label/key for step-level notifications.

- `output`: An object containing detailed output information: `title` (a short title for the check output), `summary` (a summary of the check results), `text` (detailed information about the check results, supports Markdown), and `annotations` (an array of annotation objects for inline code comments).

### Blocked build conclusion

When a build pauses at a [block step](/docs/pipelines/configure/step-types/block-step#block-step-attributes), a build-level `github_check` notification reports the check run's conclusion based on the block step's `blocked_state` attribute:

`blocked_state` | GitHub check conclusion | Summary
--- | --- | ---
`passed` | `success` | Passed and blocked
`failed` | `failure` | Failed and blocked
`running` | `action_required` | Blocked
`(not set)` | `action_required` | Blocked
{: class="responsive-table"}

### GitHub check annotations

For step-level notifications, you can include annotations that appear as inline comments on specific lines of code in pull requests:

```yaml
steps:
  - label: "Lint"
    command: "lint.sh"
    notify:
      - github_check:
          name: "Code Linting"
          output:
            annotations:
              - path: "src/main.js"
                start_line: 15
                end_line: 15
                annotation_level: "warning"
                message: "Missing semicolon"
```
{: codeblock-file="pipeline.yml"}

Each annotation object supports:

- `path`: The file path relative to the repository root
- `start_line`: The line number where the annotation starts
- `end_line`: The line number where the annotation ends
- `annotation_level`: The level of the annotation (`notice`, `warning`, or `failure`)
- `message`: The annotation message
- `start_column` (optional): The column number where the annotation starts
- `end_column` (optional): The column number where the annotation ends

### Dynamic GitHub check updates

For step-level GitHub check notifications, you can dynamically update the check output during step execution using the `buildkite-agent step update` command:

```bash
# Update the check title
buildkite-agent step update "notify.github_check.output.title" "Updated Title"

# Update the check summary
buildkite-agent step update "notify.github_check.output.summary" "Build completed successfully"

# Update the check text with detailed results
buildkite-agent step update "notify.github_check.output.text" "## Test Results\n\n✅ All tests passed"

# Add annotations (append mode)
buildkite-agent step update "notify.github_check.output.annotations" '[{"path":"src/main.js","start_line":10,"end_line":10,"annotation_level":"warning","message":"Consider refactoring this function"}]' --append
```
{: codeblock-file=".buildkite/hooks/post-command"}

This is particularly useful for displaying test results, code analysis findings, or other dynamic content that becomes available during the build process.

Build-level GitHub check notifications happen at the following [events](/docs/apis/webhooks/pipelines#events), unless you restrict them using [conditionals](/docs/pipelines/configure/notify#conditional-notifications):

- `build.finished`
- `build.failing`

Step-level GitHub check notifications happen at the following [events](/docs/apis/webhooks/pipelines#events):

- `step.failing`
- `step.finished`

## Origin check

Create a check on [Origin](/docs/pipelines/source-control/origin) to provide live status updates and rich output for builds and steps. This requires the pipeline's repository to be hosted on Origin.

> 📘 Requirements
> Origin check notifications are being rolled out to Buildkite organizations. If they're not yet available for your organization, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).
> Origin check notifications require a full 40-character commit SHA. For build-level notifications, Buildkite Pipelines defers events when the commit is `HEAD` and replays them after resolving the commit SHA. Build-level events with a short commit SHA do not trigger notifications and are not replayed.
> For step-level notifications, events that occur while the commit is `HEAD` or a short SHA do not trigger notifications and are not replayed. Only events that occur after Buildkite Pipelines resolves the full commit SHA trigger notifications.
> Annotations are supported only in step-level Origin check notifications. A build-level `origin_check` notification rejects the `annotations` attribute.

Add an Origin check notification to the `notify` array using the `origin_check` attribute:

```yaml
steps:
  - command: "tests.sh"

notify:
  - origin_check:
      key: "build"
```
{: codeblock-file="pipeline.yml"}

> 📘 Automatic build checks
> Buildkite Pipelines publishes an automatic build check to Origin by default. A build-level `origin_check` notification adds another check. To avoid creating two build checks, disable **Update commit statuses** in the pipeline's Origin settings.

You can also add Origin check notifications at the step level:

```yaml
steps:
  - label: "Tests"
    command: "bin/rspec"
    notify:
      - key: "tests-notification"
        origin_check:
          key: "tests"
          name: "Tests"
          output:
            title: "Test results"
            summary: "Run the test suite"
```
{: codeblock-file="pipeline.yml"}

### Origin check attributes

The `origin_check` attribute supports the following options:

- `key`: A stable identifier for the logical check. This attribute is required. Use a unique key for each independent check, including across [dynamic pipeline uploads](/docs/pipelines/configure/dynamic-pipelines). Runs that share a key are treated as attempts of the same check, and Cursor shows only the newest run.

- `name`: Display name for the check run. A build-level check defaults to its `key`. A step-level check defaults to the step's `label`, then its `key`, or `Step <step ID>` if neither is configured.

- `output`: A map containing detailed output information: `title` (a short result headline, up to 255 characters), `summary` (a primary result summary in Markdown, up to 65,535 UTF-8 bytes), `text` (extended result details in Markdown, up to 65,535 UTF-8 bytes), and `annotations` (an array of source or run-level annotations for step-level checks). If you don't provide output, Buildkite Pipelines generates a title and summary. Build-level output describes the build's current state. Step-level output combines the check's name and the step's current state.

### Origin check annotations

For step-level Origin check notifications, add an `annotations` array to `output` to highlight a line or range in a file, or to add a run-level note with no file location:

```yaml
steps:
  - label: "Tests"
    command: "bin/rspec"
    notify:
      - key: "tests-notification"
        origin_check:
          key: "tests"
          name: "Tests"
          output:
            title: "Test results"
            summary: "Run the test suite"
            annotations:
              - annotation_level: "warning"
                message: "One test was skipped"
              - annotation_level: "failure"
                message: "Use the inclusive range"
                title: "Invalid range"
                path: "lib/range.rb"
                start_line: 12
                end_line: 12
                start_column: 4
                end_column: 15
```
{: codeblock-file="pipeline.yml"}

Each annotation is a map with the following attributes:

- `annotation_level`: The severity of the annotation. This attribute is required. One of `notice`, `warning`, or `failure`.

- `message`: The annotation's non-empty message, up to 65,535 UTF-8 bytes. This attribute is required.

- `title`: A short title for the annotation, up to 255 characters.

- `raw_details`: Extended details for the annotation, up to 65,535 UTF-8 bytes.

- `path`: The canonical path to the file, relative to the repository root and up to 4,096 UTF-8 bytes. The path can't be absolute or include empty, `.`, or `..` segments. Provide `path` together with `start_line` and `end_line`.

- `start_line` and `end_line`: The range of lines the annotation applies to, as positive integers. `end_line` must be at or after `start_line`. Provide both together with `path`.

- `start_column` and `end_column`: The range of columns the annotation applies to, as positive integers. `end_column` must be at or after `start_column`. Provide both together with `path`, `start_line`, and `end_line`, and only when `start_line` and `end_line` are the same.

Omit all location attributes to create a run-level annotation. Origin accepts up to 100 annotations per check run. For more information, see Cursor's [Create Check Run Annotations API documentation](https://cursor.com/docs/api/origin#create-check-run-annotations).

### Dynamic Origin check updates

For step-level Origin check notifications, you can dynamically update the check output before the step finishes using the `buildkite-agent step update` command. If the step has multiple Origin check notifications, use the notification's outer `key` in brackets to select the check. You can omit the brackets when the step has only one Origin check notification. The outer key differs from the nested `origin_check.key`, which identifies the logical check in Origin.

```bash
# Update the check title
buildkite-agent step update "notify.origin_check[tests-notification].output.title" "Updated title"

# Update the check summary
buildkite-agent step update "notify.origin_check[tests-notification].output.summary" "Build completed successfully"

# Update the check text with detailed results
buildkite-agent step update "notify.origin_check[tests-notification].output.text" "## Test results\n\n✅ All tests passed"

# Append an annotation
buildkite-agent step update "notify.origin_check[tests-notification].output.annotations" '{"annotation_level":"warning","message":"Avoid this call","path":"src/main.js","start_line":10,"end_line":10}' --append
```
{: codeblock-file=".buildkite/hooks/post-command"}

The annotation value can be one annotation map or an array of annotation maps, using the same [attributes and validation](#origin-check-origin-check-annotations) as configured annotations. The `--append` flag is required. Replacing `output.annotations` returns an error.

Only the `origin_check.output.title`, `origin_check.output.summary`, and `origin_check.output.text` attributes can otherwise be updated this way. The nested `origin_check.key` and `origin_check.name` attributes can't be changed after the step starts. Changing `origin_check.key` would create a new check and leave the previous one unfinished.

> 📘 Availability
> Appending annotations to Origin checks is being rolled out to Buildkite organizations. If appends are rejected for your organization, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

### Origin check status and retries

Origin checks track a step's status throughout its lifecycle. For example, a check appears as queued while the step waits to start, in progress while it runs, and completed with a conclusion of `success`, `failure`, `cancelled`, `skipped`, or `neutral` once it finishes.

If a step automatically retries, Cursor continues to update the same check run. A manual retry gets its own run identity, job link, and start time, but keeps the same logical check. Cursor shows only the newest run under the check's `key`.

Annotations remain associated with their check run, so dynamically appended annotations from an earlier attempt don't appear on a later manual retry.

## PagerDuty change events

If you've set up a [PagerDuty integration](/docs/pipelines/integrations/notifications/pagerduty) you can send change events from your pipeline using the `pagerduty_change_event` attribute of the `notify` YAML block:

```yaml
steps:
  - command: "tests.sh"

notify:
  - pagerduty_change_event: "636d22Yourc0418Key3b49eee3e8"
```
{: codeblock-file="pipeline.yml"}

PagerDuty notifications happen at the following [event](/docs/apis/webhooks/pipelines#events):

- `build finished`

Restrict notifications to passed builds by adding a [conditional](#conditional-notifications):

```yaml
steps:
  - command: "tests.sh"

notify:
  - pagerduty_change_event: "636d22Yourc0418Key3b49eee3e8"
    if: build.state == "passed"
```
{: codeblock-file="pipeline.yml"}

## Slack channel and direct messages

You can set notifications:

- On step status and other non-build events, by extending your Slack Workspace notification service with the `notify` attribute in your `pipeline.yml`.
- On build status events in the Buildkite interface, by using a legacy Slack notification service's **Build state filtering** settings.

Before adding a `notify` attribute to your `pipeline.yml`, ensure a Buildkite organization admin has set up the [Slack Workspace](/docs/pipelines/integrations/notifications/slack-workspace) notification service (recommended), which requires only a once-off configuration for each Slack workspace and lets you notify any channel or user. The legacy [Slack](/docs/pipelines/integrations/notifications/slack) notification service is also supported but is no longer recommended for new integrations. Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan can also select the [**Manage Notification Services**](https://buildkite.com/organizations/~/security/pipelines) checkbox to allow their users to create, edit, or delete notification services.

- The recommended _Slack Workspace_ notification service requires a once-off configuration (only one per Slack workspace) in Buildkite, and then allows you to notify specific Slack channels or users, or both, directly within relevant pipeline steps.

- The legacy _Slack_ notification service requires you to first configure one or more of these services for a channel or user, along with the pipelines, branches and build states that these channels or users receive notifications for. Once configured, your pipelines generate automated notifications whenever the conditions in these notification services are met. You can also use the `notify` attribute in your `pipeline.yml` file for more fine grained control, by mentioning specific channels and users in these attributes, as long as legacy Slack notification services have been created for these channels and users. If you mention any channels or users in a pipeline `notify` attribute for whom a legacy Slack notification service has not yet been configured, the notification is not sent. For a simplified configuration experience, use the [Slack Workspace](/docs/pipelines/integrations/notifications/slack-workspace) notification service instead.

Learn more about the [Slack Workspace](/docs/pipelines/integrations/notifications/slack-workspace) and legacy [Slack](/docs/pipelines/integrations/notifications/slack) notification services within [Other integrations](/docs/pipelines/integrations).

Once a Slack channel or workspace has been configured in your organization, add a Slack notification to your pipeline using the `slack` attribute of the `notify` YAML block.

> 🚧
> When using only a channel name, you must specify this name in quotes. Otherwise, the `#` will cause the channel name to be treated as a comment.
> If you have a Slack notification service configured for a given Slack channel and you either rename this channel, or change the channel's visibility from public to private, then you will need to set up a new Slack notification service to accommodate this modification. This issue does not affect the Slack Workspace notification service, since only one service needs to be configured for a given Slack workspace. To avoid this issue entirely, consider using a [Slack channel ID](/docs/pipelines/configure/notify#slack-channel-and-direct-messages-notify-using-a-slack-channel-or-conversation-id) instead.

### Notify a channel in all workspaces

You can notify a channel in all workspaces by providing the channel name in the `pipeline.yml`.

Build-level notifications to the `#general` channel of all configured workspaces:

```yaml
steps:
  - command: "tests.sh"

notify:
  - slack: "#general"
```
{: codeblock-file="pipeline.yml"}

Step-level notifications to the `#general` channel of all configured workspaces:

```yaml
steps:
  - label: "Example Test - pass"
    command: echo "Hello!"
    notify:
      - slack: "#general"
```
{: codeblock-file="pipeline.yml"}

> 📘 Step-level vs build-level notifications
> A step-level notify step will ignore the requirements of a build-level notification. If a build-level notification condition is that it runs only on `main`, a step-level notification without branch conditionals will run on all branches.

### Notify a user in all workspaces

You can notify a user in all workspaces configured through your Slack or Slack Workspace notification services by providing their username or user ID, respectively, in the `pipeline.yml`.

> 📘
> Unlike Slack notification service notifications, which are sent directly to the user's Slack account, the Slack Workspace notification service sends notifications to the user's **Buildkite Builds** app in Slack.

#### Build-level notifications

When using legacy [Slack notification services](/docs/pipelines/integrations/notifications/slack), specify the user's handle (for example, `@someuser`) to notify this user about a build. The user receives a notification in all Slack workspaces they have been configured for with this service type. For example:

```yaml
notify:
  - slack: "@someuser"
```
{: codeblock-file="pipeline.yml"}

or:

```yaml
notify:
  - slack:
      channels: ["@someuser"]
```

or:

```yaml
notify:
  - slack:
      channels:
        - "@someuser"
```

When using the [Slack Workspace notification service](/docs/pipelines/integrations/notifications/slack-workspace), specify the user's user ID (for example, `U12AB3C456D`) instead of their user handle (`@someuser`), to notify this user about a build in the configured Slack workspace. For example:

```yaml
notify:
  - slack: "U12AB3C456D"
```
{: codeblock-file="pipeline.yml"}

or:

```yaml
notify:
  - slack:
      channels: ["U12AB3C456D"]
```

or:

```yaml
notify:
  - slack:
      channels:
        - "U12AB3C456D"
```

#### Step-level notifications

When using the legacy [Slack notification services](/docs/pipelines/integrations/notifications/slack), specify the user's handle (for example, `@someuser`) to notify this user about this step's job. The user receives a notification in all Slack workspaces they have been configured for with this service type. For example:

```yaml
steps:
  - label: "Example Test - pass"
    command: echo "Hello!"
    notify:
      - slack: "@someuser"
```
{: codeblock-file="pipeline.yml"}

When using the [Slack Workspace notification service](/docs/pipelines/integrations/notifications/slack-workspace), specify the user's user ID (for example, `U12AB3C456D`) instead of their user handle (`@someuser`), to notify this user about this step's job in the configured Slack workspace. For example:

```yaml
steps:
  - label: "Example Test - pass"
    command: echo "Hello!"
    notify:
      - slack: "U12AB3C456D"
```
{: codeblock-file="pipeline.yml"}

### Notify using a Slack channel or conversation ID

When using the [Slack Workspace notification service](/docs/pipelines/integrations/notifications/slack-workspace), you can specify a Slack ID instead of a channel name. Slack IDs are more stable than channel names as they remain valid even if the channel is renamed or its visibility changes.

Supported ID prefixes:

- `C` — public or private channel ID (for example, `C0B1SRLV43S`)
- `D` — direct message ID (the Buildkite Builds app must be invited to the conversation)
- `G` — multi-person group direct message ID

Build-level notification using a channel ID:

```yaml
notify:
  - slack: "C0B1SRLV43S"
```
{: codeblock-file="pipeline.yml"}

Step-level notification using a channel ID:

```yaml
steps:
  - label: "Example test"
    command: echo "Hello!"
    notify:
      - slack: "C0B1SRLV43S"
```
{: codeblock-file="pipeline.yml"}


To find a channel's Slack ID, right-click the channel name in Slack and select **View channel details**. The ID is displayed at the bottom of the panel.

> 📘 Notification delivery failures
> Notification delivery can still fail if the Buildkite Builds app does not have permission to post to that destination. For private channels, a Slack admin may need to reinstall the app or add it to the channel. For direct messages (`D` prefix), the app must be explicitly invited to the conversation.

### Notify a channel in one workspace

You can notify one particular workspace and channel by specifying the workspace name.

Build-level notifications:

```yaml
steps:
  - command: "tests.sh"

notify:
  # Notify channel
  - slack: "buildkite-community#general"
```
{: codeblock-file="pipeline.yml"}

Step-level notifications:

```yaml
steps:
  - label: "Example Test - pass"
    command: echo "Hello!"
    notify:
      # Notify channel
      - slack: "buildkite-community#general"
```
{: codeblock-file="pipeline.yml"}

> 🚧 Replace Slack IDs in build-level notifications when using multiple workspaces
> If your organization has more than one Slack Workspace integration enabled, an unqualified Slack ID for a channel, conversation, or user can't identify a workspace in a build-level notification. Prefix the ID with the workspace slug and `@`, for example, `buildkite-community@U12345678`. An unqualified channel name such as `#general` remains supported. This validation does not apply to step-level notifications. For a [scheduled build](/docs/pipelines/configure/workflows/scheduled-builds#invalid-notification-configuration), an invalid build-level notification disables the schedule until you correct the `notify` configuration.

### Notify multiple teams and channels

You can specify multiple teams and channels by listing them in the `channels` attribute.

Build-level notifications:

```yaml
notify:
  - slack:
      channels:
        - "buildkite-community#sre"
        - "buildkite-community#announcements"
        - "buildkite-team#monitoring"
        - "#general"
```
{: codeblock-file="pipeline.yml"}

Step-level notifications:

```yaml
steps:
  - label: "Example Test - pass"
    command: echo "Hello!"
    notify:
      - slack:
          channels:
            - "buildkite-community#sre"
            - "buildkite-community#announcements"
            - "buildkite-team#monitoring"
            - "#general"
```
{: codeblock-file="pipeline.yml"}

### Custom messages

You can define a custom message to send in the notification using the `message` attribute.

Build-level notifications:

```yaml
notify:
  - slack:
      channels:
        - "buildkite-community#sre"
      message: "SRE related information here..."
  - slack:
      channels:
        - "buildkite-community#announcements"
      message: "General announcement for the team here..."
```
{: codeblock-file="pipeline.yml"}

Step-level notifications:

```yaml
steps:
  - label: "Example Test - pass"
    command: echo "Hello!"
    notify:
      - slack:
          channels:
            - "buildkite-community#sre"
          message: "SRE related information here..."
      - slack:
          channels:
            - "buildkite-community#announcements"
          message: "General announcement for the team here..."
```
{: codeblock-file="pipeline.yml"}

> 📘
> You can also send notifications with custom messages to specific users with the relevant syntax mentioned in [Notify a user in all workspaces](#slack-channel-and-direct-messages-notify-a-user-in-all-workspaces). Employ the appropriate user notification syntax based on whether you have configured the recommended Slack Workspace or the legacy Slack notification service.

### Custom messages with user mentions

To mention a specific user in a custom message within a notification, use the `<@user-id>` annotation, substituting `userid` with the Slack user ID of the person to mention. See the [Slack documentation on mentioning users](https://api.slack.com/reference/surfaces/formatting#mentioning-users) for more details, including how to find a particular user's user ID. You can even mention user groups using the `<!subteam^$subteam-id>` annotation (where the first `subteam` is literal text)! See the [Slack documentation on mentioning user groups](https://api.slack.com/reference/surfaces/formatting#mentioning-groups) for more information.

Build-level notifications:

```yaml
notify:
  - slack:
      channels:
        - "#general"
      message: "This message will ping the user with ID U024BE7LH <@U024BE7LH>!"
```
{: codeblock-file="pipeline.yml"}

Step-level notifications:

```yaml
steps:
  - label: "Slack mention"
    command: echo "Sending a notification with a mention"
    notify:
      - slack:
          channels:
            - "#general"
          message: "This message will ping the group with ID SAZ94GDB8 <!subteam^SAZ94GDB8>!"
```
{: codeblock-file="pipeline.yml"}

> 🚧 Build creator environment variable
> You cannot substitute `user` with the build creator environment variable value.

### Conditional Slack notifications

You can also add [conditionals](/docs/pipelines/configure/notify#conditional-notifications) to restrict the events on which notifications are sent:

```yaml
notify:
  - slack: "#general"
    if: build.state == "passed"
```
{: codeblock-file="pipeline.yml"}

See [Supported variables](/docs/pipelines/configure/conditionals#variable-and-syntax-reference-variables) for more conditional variables that can be used in the `if` attribute.

You can use `pipeline.started_passing` and `pipeline.started_failing` in your `if` statements when you are using the [Slack Workspace](/docs/pipelines/integrations/notifications/slack-workspace) notification service. These conditionals are not supported by the legacy [Slack](/docs/pipelines/integrations/notifications/slack) notification service. They can also be used with build-level [GitHub commit status](#github-commit-status-report-only-failures-and-recoveries) notifications.

Build-level Slack notifications happen at the following [event](/docs/apis/webhooks/pipelines#events):

- `build.finished`
- `build.failing`

Step-level Slack notifications happen at the following [events](/docs/apis/webhooks/pipelines#events):

- `step.finished`
- `step.failing`

An example to deliver slack notification when a step is [soft-failed](/docs/pipelines/configure/soft-fail):

```yaml
steps:
  - command: exit -1
    soft_fail: true
    notify:
      - slack:
          channels: ["#general"]
          message: "Step has soft failed."
        if: step.outcome == "soft_failed"
```
{: codeblock-file="pipeline.yml"}

### Notify only on first failure

The `pipeline.started_failing` conditional is designed to only send notifications when a pipeline transitions from a passing state to a failing state - not for every failed build. This prevents excessive notifications, while ensuring teams are immediately alerted when something goes wrong.

```yaml
notify:
  - slack: "#builds"
    if: build.branch == "main" && pipeline.started_failing
```
{: codeblock-file="pipeline.yml"}

#### When to use

The `pipeline.started_failing` conditional might be valuable for teams that:

- Want immediate alerts when something breaks but don't want repeated notifications for consecutive failures.
- Have flaky tests or environments where builds might fail multiple times in a row.
- Implement workflows where quick feedback on state changes is more important than being notified about every individual failure.

### Notify only on first pass

The `pipeline.started_passing` conditional is designed to only send notifications when a pipeline transitions from a failing state to a passing state - not for every successful build. This prevents excessive notifications, while ensuring teams are immediately alerted when issues are resolved.

```yaml
notify:
  - slack: "#builds"
    if: build.branch == "main" && pipeline.started_passing
```
{: codeblock-file="pipeline.yml"}

#### When to use

The `pipeline.started_passing` conditional might be valuable for teams that:

- Need to track when build issues are resolved after failures.
- Prefer to avoid notifications for builds that were already passing.

### Notify on all failures and first successful pass

This combined pattern sends notifications for all failed builds and the first successful build after failures. It provides comprehensive failure coverage, while avoiding excessive notifications for consecutive successful builds.

```yaml
notify:
  - slack: "#builds"
    if: build.state == "failed" || pipeline.started_passing
```
{: codeblock-file="pipeline.yml"}

You can add a branch filter to this conditional pattern to target specific branches:

```yaml
notify:
  - slack: "#critical-alerts"
    if: (build.state == "failed" || pipeline.started_passing) && build.branch == "main"
```
{: codeblock-file="pipeline.yml"}

Different messages can also be used to differentiate between failures and recoveries:

```yaml
notify:
  - slack:
      channels: ["#team-alerts"]
      message: "🔴 Build failed on ${BUILDKITE_BRANCH}"
    if: build.state == "failed"
  - slack:
      channels: ["#team-alerts"]
      message: "✅ Build recovered on ${BUILDKITE_BRANCH}"
    if: pipeline.started_passing
```
{: codeblock-file="pipeline.yml"}

#### When to use

These conditionals might be valuable for teams that want to be notified about each build failure but avoid notifications for consecutive successful builds.

## Webhooks

Send a notification to a webhook URL from your pipeline using the `webhook` attribute of the `notify` YAML block:

```yaml
steps:
  - command: "tests.sh"

notify:
  - webhook: "https://webhook.site/32raf257-168b-5aca-9067-3b410g78c23a"
```
{: codeblock-file="pipeline.yml"}

The `webhook` attribute accepts a single webhook URL as a string. To send notifications to more than one endpoint, add each URL as a separate webhook attribute:

```yaml
steps:
  - command: "tests.sh"

notify:
  - webhook: "https://webhook.site/82n740x6-168b-5aca-9067-3b410g78c23a"
  - webhook: "https://webhook.site/32raf257-81b6-9067-5aca-78s09m6102b4"
  - webhook: "https://webhook.site/27f518bw-9067-5aca-b681-102c847j917z"
```
{: codeblock-file="pipeline.yml"}

Webhook notifications happen at the following [events](/docs/apis/webhooks/pipelines#events), unless you restrict them using [conditionals](/docs/pipelines/configure/notify#conditional-notifications):

- `build.scheduled`: A build has been scheduled.
- `build.running`: A build has started running.
- `build.failing`: A build is failing.
- `build.finished`: A build has finished.
- `build.skipped`: A build has been skipped.

Each webhook request includes the event identifier in the `X-Buildkite-Event` header and the `event` field of the JSON request body. Use these identifiers to distinguish events in your webhook handler.

### Send a step failure alert to Microsoft Teams

To alert a Microsoft Teams channel when a specific step fails, send an Adaptive Card from a command step. The `webhook` notification in Buildkite Pipelines sends a build event rather than a Teams card.

1. In Microsoft Teams, [create a webhook using Workflows](https://learn.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook#create-webhooks-using-workflows). Choose a workflow that posts cards to your channel and accepts requests from **Anyone**. Anyone with the URL can trigger the workflow.
1. Store the webhook URL as a [Buildkite secret](/docs/pipelines/security/secrets/buildkite-secrets#create-a-secret) named `TEAMS_WEBHOOK_URL`.
1. Add the following steps to your pipeline. The notification step requires Buildkite agent v3.106.0 or later, `jq`, and `curl`.

```yaml
steps:
  - label: "Tests"
    key: tests
    command: npm test

  - label: "Notify Teams if tests fail"
    depends_on: tests
    allow_dependency_failure: true
    secrets:
      - TEAMS_WEBHOOK_URL
    command: |
      outcome=$(buildkite-agent step get outcome --step tests) || exit 1
      if [ "$$outcome" = "hard_failed" ]; then
        jq -n --arg url "$$BUILDKITE_BUILD_URL" '{
          type: "message",
          attachments: [{
            contentType: "application/vnd.microsoft.card.adaptive",
            content: {
              type: "AdaptiveCard",
              version: "1.2",
              body: [{type: "TextBlock", text: "Tests failed"}],
              actions: [{type: "Action.OpenUrl", title: "View build", url: $$url}]
            }
          }]
        }' | curl --fail --silent --show-error \
          -H 'Content-Type: application/json' --data-binary @- "$$TEAMS_WEBHOOK_URL"
      fi
```
{: codeblock-file="pipeline.yml"}

[`allow_dependency_failure`](/docs/pipelines/configure/depends-on#allowing-dependency-failures) lets the notification step run even if `tests` fails. The step checks the [test outcome](/docs/agent/cli/reference/step) and sends a card only for `hard_failed`. The build still fails. The `$$` escape prevents the agent from expanding variables during pipeline upload.

## Build states

<%= render_markdown partial: 'pipelines/configure/build_states' %>

See the full [build states diagram](/docs/pipelines/configure/defining-steps#build-states) for more information on how builds transition between states.
