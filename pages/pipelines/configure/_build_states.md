A build state can be one of the following values:

`creating`, `scheduled`, `running`, `passed`, `failing`, `failed`, `blocked`, `canceling`, `canceled`, `skipped`, `not_run`.

You can query for `finished` builds to return builds in any of the following states: `passed`, `failed`, `blocked`, or `canceled`.

> 🚧
> A synchronous trigger step can remain in the `running` state while its child build is blocked with a failed or running blocked state. A child build that finishes as `failed` normally finishes its trigger job with a failure. See [maximum build lifetime](/docs/pipelines/configure/maximum-build-lifetime) for what happens to overdue builds.
> When all the steps in a build are skipped (either by using the skip attribute or by using the `if` condition), the build state will be marked as `not_run`.
> By default, all steps depend on the step that uploads them. They will not run until the uploading step is finished.
> Unlike the [`notify` attribute](/docs/pipelines/configure/notify), the build state value for a [`steps` attribute](/docs/pipelines/configure/defining-steps) may differ depending on the state of a pipeline. For example, when a build is blocked within a `steps` section, the `state` value in the [API response for getting a build](/docs/apis/rest-api/builds#get-a-build) retains its last value (for example, `passed`), rather than having the value `blocked`, and instead, the response also returns a `blocked` field with a value of `true`.

Buildkite Pipelines processes overdue builds in the background, canceling them or marking them as passed or failed according to their state. The cancellation reason `maximum_lifetime_reached` is not a build state. See [Maximum build lifetime](/docs/pipelines/configure/maximum-build-lifetime) for the restrictions and outcomes after a build's maximum lifetime.
