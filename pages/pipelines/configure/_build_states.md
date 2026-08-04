A build state can be one of the following values:

`creating`, `scheduled`, `running`, `passed`, `failing`, `failed`, `blocked`, `canceling`, `canceled`, `skipped`, `not_run`.

You can query for `finished` builds to return builds in any of the following states: `passed`, `failed`, `blocked`, or `canceled`.

> 🚧
> When a triggered build fails, the step that triggered it remains in the `running` state until [automatic build finalization](/docs/pipelines/configure/automatic-build-finalization) resolves it after the build reaches its maximum lifetime.
> When all the steps in a build are skipped (either by using the skip attribute or by using the `if` condition), the build state will be marked as `not_run`.
> By default, all steps depend on the step that uploads them. They will not run until the uploading step is finished.
> Unlike the [`notify` attribute](/docs/pipelines/configure/notify), the build state value for a [`steps` attribute](/docs/pipelines/configure/defining-steps) may differ depending on the state of a pipeline. For example, when a build is blocked within a `steps` section, the `state` value in the [API response for getting a build](/docs/apis/rest-api/builds#get-a-build) retains its last value (for example, `passed`), rather than having the value `blocked`, and instead, the response also returns a `blocked` field with a value of `true`.

Builds that reach their maximum lifetime are finalized asynchronously. Depending on their current state, Buildkite Pipelines cancels them or finalizes them as passed or failed. The cancellation reason `maximum_lifetime_reached` is not a build state. See [Automatic build finalization](/docs/pipelines/configure/automatic-build-finalization) for maximum build lifetime behavior and final outcomes.
