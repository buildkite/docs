# Automatic build finalization

Buildkite automatically finalizes builds that reach their build deadline. Finalization prevents old builds from remaining active or being reopened indefinitely.

The default build deadline is 30 days after the root build was created. Your organization's effective [Build deadline service quota](/docs/platform/limits#pipelines-limits) can differ from this default.

Build Deadlines are separate from [command job timeouts](/docs/pipelines/configure/build-timeouts) and [build retention](/docs/pipelines/configure/build-retention). A deadline limits how long a build can remain active or mutable. It does not set a command job's timeout or delete build data.

## How deadlines are calculated

For a build created directly by a webhook, schedule, API request, or user, Buildkite calculates the deadline from the build's `created_at` timestamp and the organization's current Build deadline quota.

Buildkite calculates deadlines when it evaluates a build rather than storing a fixed deadline on each build. Changing the quota therefore changes the effective deadline for existing builds.

### Triggered builds

Builds created by [trigger steps](/docs/pipelines/configure/step-types/trigger-step) belong to the same trigger tree as the original root build. The root build's deadline controls whether synchronous and asynchronous descendants can add or reopen work. A triggered build does not receive a new deadline window for these operations.

Buildkite rejects an operation that would add or reopen work if it cannot determine the trigger-tree root. This prevents an unresolved trigger relationship from bypassing the deadline.

Automatic finalization of asynchronous descendants can occur later than the root deadline. Buildkite sweeps an asynchronous build for finalization based on that build's own age, while the root deadline already prevents mutations across the trigger tree.

## When finalization occurs

The deadline becomes binding as soon as the calculated deadline is reached. From that point, Buildkite rejects operations that would add or reopen work.

Visible finalization is asynchronous. Buildkite scans for builds to finalize each hour and processes them in the background, so a build can appear active after its calculated deadline. Do not rely on automatic finalization to stop a running job at an exact time. Use a [command timeout](/docs/pipelines/configure/build-timeouts#command-timeouts) when a job must stop within a specific period.

## Final build states

Automatic finalization does not cancel every build. The result depends on the build's state when Buildkite finalizes it.

| Build state at finalization | Result |
| --- | --- |
| `scheduled` | Canceled with `cancel_reason: "deadline_exceeded"` |
| `running` | Canceled with `cancel_reason: "deadline_exceeded"` |
| `failing` | Canceled with `cancel_reason: "deadline_exceeded"` |
| `blocked` with no resolved blocked state | Passed |
| `blocked` with blocked state `passed` | Passed |
| `blocked` with blocked state `failed` | Failed |
| `blocked` with blocked state `running` | Canceled with `cancel_reason: "deadline_exceeded"` |
| `creating`, `canceling`, or a terminal state | No additional transition |

`deadline_exceeded` is a cancellation reason, not a build state. Deadline-canceled builds appear as **Canceled (build deadline reached)** in the Buildkite interface.

## Operations after the deadline

After the applicable root deadline, Buildkite prevents operations that would add work to or reopen the trigger tree.

| Operation | Behavior after the deadline |
| --- | --- |
| Manually retry a job | Rejected |
| Retry all failed jobs | Rejected |
| Run a pending automatic retry | The retry is not run |
| Unblock a block or input step | Rejected |
| Upload more pipeline steps | Rejected |
| Rebuild a root build | Allowed. The rebuild creates a new root build with a new deadline |
| Rebuild a triggered build | Rejected. The rebuild would reopen the existing trigger tree |

These restrictions apply even when the original build has already reached a terminal state. Existing job attempts, logs, artifacts, and other retained build data remain available according to your plan's [retention period](/docs/pipelines/configure/build-retention).

## API behavior

Deadline-canceled builds return `"state": "canceled"` and `"cancel_reason": "deadline_exceeded"` from the [REST API](/docs/apis/rest-api/builds). The GraphQL API exposes the same reason through `Build.cancelReason`.

Blocked builds that automatic finalization resolves as passed or failed do not have the `deadline_exceeded` cancellation reason because they were not canceled.

REST and GraphQL mutations return an error when a retry, unblock, triggered-build rebuild, or pipeline upload would cross the applicable deadline. See the endpoint documentation for the exact REST status and error message:

- [Rebuild a build](/docs/apis/rest-api/builds#rebuild-a-build)
- [Retry failed jobs for a build](/docs/apis/rest-api/builds#retry-failed-jobs-for-a-build)
- [Retry a job](/docs/apis/rest-api/jobs#retry-a-job)
- [Unblock a job](/docs/apis/rest-api/jobs#unblock-a-job)

## Notifications

Deadline cancellation follows the normal build cancellation path. Configured customer notifications can run, including webhooks, Slack and email notifications, source-provider statuses, and checks.

When automatic finalization resolves a blocked build as passed or failed, Buildkite suppresses customer notification fan-out because the build's resolved outcome has not changed. Customer webhooks, Slack and email notifications, source-provider statuses, checks, and other notification-provider updates are not sent for this transition.

Internal build-finished events, interface updates, metrics, and trigger propagation can still occur when customer notifications are suppressed.

## Related controls

- [Build timeouts](/docs/pipelines/configure/build-timeouts) limit a command job's run time or how long a scheduled job waits for an agent. Buildkite does not currently reduce a command job timeout to the remaining build-deadline window.
- [Build retention](/docs/pipelines/configure/build-retention) controls when Buildkite removes build records, logs, and artifacts. Automatic finalization does not change retention periods.
