# Maximum build lifetime

Buildkite Pipelines limits how long you can retry jobs, unblock steps, or upload steps to a build. Overdue builds are processed in the background. Depending on their state, Buildkite Pipelines cancels them or marks them as passed or failed.

The default maximum build lifetime is 30 days. The effective [Maximum build lifetime service quota](/docs/platform/limits#pipelines-limits) for your organization can differ from this default.

Maximum build lifetime is separate from [command job timeouts](/docs/pipelines/configure/build-timeouts) and [build retention](/docs/pipelines/configure/build-retention). The lifetime includes time spent waiting, even when no command job runs. It does not set a command job's timeout or delete build data.

## Retry, unblock, and rebuild restrictions

These restrictions apply as soon as a build reaches its stored deadline, even if it still appears active or has already finished.

A _root build_ is a build that was not created by a trigger step.

| Operation | Behavior after reaching the maximum lifetime |
| --- | --- |
| Manually retry a job | Rejected |
| Retry all failed jobs | Rejected |
| Run a pending automatic retry | The retry is not run |
| Unblock a block or input step | Rejected |
| Upload more pipeline steps | Rejected |
| Rebuild a root build | Allowed. The rebuild creates a new root build with a new maximum lifetime |
| Rebuild a triggered build | Rejected, including asynchronous builds |
{: class="two-column"}

Rebuilding a triggered build retries its parent's trigger job. Both the triggered build and the parent must be within their maximum lifetimes.

An asynchronous build can still be within its maximum lifetime when its parent reaches its deadline. Buildkite Pipelines rejects rebuilding it in that case.

Existing jobs can still become runnable, acquire agents, or create triggered builds before background processing cancels the build. The deadline does not immediately stop work already in the build.

## How maximum build lifetime is calculated

For a root build, Buildkite Pipelines adds the organization's Maximum build lifetime quota to the build's `created_at` timestamp. The quota value is taken at creation time. Buildkite Pipelines stores the deadline as `max_lifetime_at`.

Changing the quota affects newly created root and asynchronous builds. It does not change deadlines already stored on existing builds.

### Triggered builds

Builds created by [trigger steps](/docs/pipelines/configure/step-types/trigger-step) receive deadlines according to the trigger type:

- A synchronous child inherits its parent's stored deadline. Creating the child does not start a new maximum-lifetime window, even if the quota has changed.
- An asynchronous child receives a fresh deadline based on its own creation time and the organization's quota at that time. Synchronous children of that asynchronous build inherit its deadline, not the original root build's deadline.

## What happens to overdue builds

Buildkite Pipelines scans hourly for overdue root and asynchronous builds, then processes them in the background. A build can appear active after its deadline. Use a [command timeout](/docs/pipelines/configure/build-timeouts#command-timeouts) when a job must stop within a specific period.

The scan does not select synchronous children independently. Canceling a parent propagates cancellation to its unfinished synchronous children.

A blocked build has a separate _blocked state_ that records the outcome of its work while it waits for approval. Buildkite Pipelines uses this value to determine whether an overdue blocked build passes, fails, or enters cancellation.

| Build state when processed | Result |
| --- | --- |
| `scheduled` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `running` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `failing` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `blocked` with no blocked state set | Passed |
| `blocked` with blocked state `passed` | Passed |
| `blocked` with blocked state `failed` | Failed |
| `blocked` with blocked state `running` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `creating`, `canceling`, or a terminal state | No additional transition |
{: class="two-column"}

Builds selected for cancellation enter `canceling` and become `canceled` once cancellation completes. Builds already in a terminal state are not selected.

Marking a blocked build as passed or failed does not approve its block or run downstream steps. A build waiting for deployment approval can therefore pass even though the deployment never ran. Blocked jobs remain blocked.

`maximum_lifetime_reached` is a cancellation reason, not a build state. Builds canceled for this reason appear as **Canceled after reaching its maximum lifetime** in the Buildkite interface.

## API behavior

Builds canceled after reaching their maximum lifetime return `"state": "canceled"` and `"cancel_reason": "maximum_lifetime_reached"` from the [REST API](/docs/apis/rest-api/builds). The GraphQL API exposes the same reason through `Build.cancelReason`.

Blocked builds marked as passed or failed after their deadline do not have this cancellation reason because they were not canceled.

REST API requests and GraphQL mutations return errors for restricted operations after the deadline. See the endpoint documentation for the exact REST status and error message:

- [Rebuild a build](/docs/apis/rest-api/builds#rebuild-a-build)
- [Retry failed jobs for a build](/docs/apis/rest-api/builds#retry-failed-jobs-for-a-build)
- [Retry a job](/docs/apis/rest-api/jobs#retry-a-job)
- [Unblock a job](/docs/apis/rest-api/jobs#unblock-a-job)

## Notifications

Cancellation after reaching the maximum lifetime follows the normal build cancellation path. Configured customer notifications can run, including webhooks, Slack and email notifications, source-provider statuses, and checks.

When Buildkite Pipelines marks an overdue blocked build as passed or failed, it does not send customer notifications or notification-provider updates. These include:

- Webhooks
- Slack and email notifications
- Source-provider statuses and checks

Internal build-finished events, interface updates, metrics, and trigger propagation can still occur when customer notifications are suppressed.

## Related controls

- [Build timeouts](/docs/pipelines/configure/build-timeouts) limit a command job's run time or how long a scheduled job waits for an agent. Buildkite Pipelines does not currently reduce a command job timeout to the remaining maximum build lifetime.
- [Build retention](/docs/pipelines/configure/build-retention) controls when Buildkite removes build records, logs, and artifacts. Maximum build lifetime does not change retention periods.
