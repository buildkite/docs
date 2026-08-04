# Automatic build finalization

Buildkite Pipelines automatically finalizes builds that reach their maximum lifetime. Finalization prevents old builds from remaining active or being reopened indefinitely.

The default maximum build lifetime is 30 days after the root build was created. The effective [Maximum build lifetime service quota](/docs/platform/limits#pipelines-limits) for your organization can differ from this default.

Maximum build lifetime is separate from [command job timeouts](/docs/pipelines/configure/build-timeouts) and [build retention](/docs/pipelines/configure/build-retention). It does not set a command job's timeout or delete build data.

## How maximum build lifetime is calculated

For a build created directly by a webhook, schedule, API request, or user, Buildkite Pipelines calculates the maximum lifetime from the build's `created_at` timestamp and the organization's current Maximum build lifetime quota.

Buildkite Pipelines calculates the maximum lifetime when it evaluates a build rather than storing a fixed end time on each build. Changing the quota therefore changes when existing builds reach their maximum lifetime.

### Triggered builds

Builds created by [trigger steps](/docs/pipelines/configure/step-types/trigger-step) belong to the same trigger tree as the original root build. The root build's maximum lifetime controls whether synchronous and asynchronous descendants can add or reopen work. A triggered build does not receive a new maximum lifetime window for these operations.

Buildkite Pipelines rejects an operation that would add or reopen work if it cannot determine the trigger-tree root. This prevents an unresolved trigger relationship from bypassing the maximum lifetime.

Automatic finalization of asynchronous descendants can occur after the root build reaches its maximum lifetime. Buildkite Pipelines sweeps an asynchronous build for finalization based on that build's own age. The root build's maximum lifetime already prevents mutations across the trigger tree.

## When finalization occurs

The maximum lifetime becomes binding as soon as a build reaches it. From that point, Buildkite Pipelines rejects operations that would add or reopen work.

Visible finalization is asynchronous. Buildkite Pipelines scans for builds to finalize each hour and processes them in the background, so a build can appear active after reaching its maximum lifetime. Do not rely on automatic finalization to stop a running job at an exact time. Use a [command timeout](/docs/pipelines/configure/build-timeouts#command-timeouts) when a job must stop within a specific period.

## Final build states

Automatic finalization does not cancel every build. The result depends on the build's state when Buildkite finalizes it.

| Build state at finalization | Result |
| --- | --- |
| `scheduled` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `running` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `failing` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `blocked` with no resolved blocked state | Passed |
| `blocked` with blocked state `passed` | Passed |
| `blocked` with blocked state `failed` | Failed |
| `blocked` with blocked state `running` | Canceled with `cancel_reason: "maximum_lifetime_reached"` |
| `creating`, `canceling`, or a terminal state | No additional transition |

`maximum_lifetime_reached` is a cancellation reason, not a build state. Builds canceled for this reason appear as **Canceled after reaching its maximum lifetime** in the Buildkite interface.

## Operations after reaching the maximum lifetime

After the root build reaches its maximum lifetime, Buildkite Pipelines prevents operations that would add work to or reopen the trigger tree.

| Operation | Behavior after reaching the maximum lifetime |
| --- | --- |
| Manually retry a job | Rejected |
| Retry all failed jobs | Rejected |
| Run a pending automatic retry | The retry is not run |
| Unblock a block or input step | Rejected |
| Upload more pipeline steps | Rejected |
| Rebuild a root build | Allowed. The rebuild creates a new root build with a new maximum lifetime |
| Rebuild a triggered build | Rejected. The rebuild would reopen the existing trigger tree |

These restrictions apply even when the original build has already reached a terminal state. Existing job attempts, logs, artifacts, and other retained build data remain available according to your plan's [retention period](/docs/pipelines/configure/build-retention).

## API behavior

Builds canceled after reaching their maximum lifetime return `"state": "canceled"` and `"cancel_reason": "maximum_lifetime_reached"` from the [REST API](/docs/apis/rest-api/builds). The GraphQL API exposes the same reason through `Build.cancelReason`.

Blocked builds that automatic finalization resolves as passed or failed do not have the `maximum_lifetime_reached` cancellation reason because they were not canceled.

REST and GraphQL mutations return an error when a retry, unblock, triggered-build rebuild, or pipeline upload occurs after the build reaches its maximum lifetime. See the endpoint documentation for the exact REST status and error message:

- [Rebuild a build](/docs/apis/rest-api/builds#rebuild-a-build)
- [Retry failed jobs for a build](/docs/apis/rest-api/builds#retry-failed-jobs-for-a-build)
- [Retry a job](/docs/apis/rest-api/jobs#retry-a-job)
- [Unblock a job](/docs/apis/rest-api/jobs#unblock-a-job)

## Notifications

Cancellation after reaching the maximum lifetime follows the normal build cancellation path. Configured customer notifications can run, including webhooks, Slack and email notifications, source-provider statuses, and checks.

When automatic finalization resolves a blocked build as passed or failed, Buildkite suppresses customer notification fan-out because the build's resolved outcome has not changed. Customer webhooks, Slack and email notifications, source-provider statuses, checks, and other notification-provider updates are not sent for this transition.

Internal build-finished events, interface updates, metrics, and trigger propagation can still occur when customer notifications are suppressed.

## Related controls

- [Build timeouts](/docs/pipelines/configure/build-timeouts) limit a command job's run time or how long a scheduled job waits for an agent. Buildkite Pipelines does not currently reduce a command job timeout to the remaining maximum build lifetime.
- [Build retention](/docs/pipelines/configure/build-retention) controls when Buildkite removes build records, logs, and artifacts. Automatic finalization does not change retention periods.
