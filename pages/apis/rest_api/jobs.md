# Jobs API

A job is the execution of a command step during a build. Jobs run the commands, scripts, or plugins defined in the step.

A job can be in various states during its lifecycle, such as `pending`, `scheduled`, `running`, `finished`, `failed`, `canceled`, and others. These states represent the execution state of the job as it progresses through the build system.

A running command job can also declare an expected failure before it finishes by using [promise job failure](/docs/pipelines/configure/promise-job-failure). In that case, the job state remains `running`, and the job payload includes the promised exit status and the time when the promise was recorded.

When you need to find failed jobs in a large build, query jobs directly rather than fetching a build with all nested jobs. Failed-job filtering can include terminally failed jobs and running jobs that have declared a promised failure.

A command job's `concurrency_wait_time_ms` field reports how long the job waited for a [concurrency group](/docs/pipelines/configure/workflows/controlling-concurrency#concurrency-groups) slot, in milliseconds. It's `0` when the job passed through the concurrency group without waiting. It's `null` when the job didn't use a concurrency group, when the job hasn't finished waiting yet, or when the wait time can't be separated from a [platform limit](/docs/pipelines/configure/defining-steps#job-states-platform-limits) wait.

## List jobs

Returns a paginated list of jobs in a build.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs"
```

```json
{
  "items": [
    {
      "id": "b63254c0-3271-4a98-8270-7cfbd6c2f14e",
      "graphql_id": "Sm9iLS0tMTQ4YWQ0MzgtM2E2My00YWIxLWIzMjItNzIxM2Y3YzJhMWFi",
      "type": "script",
      "name": ":package: Build",
      "step_key": "build",
      "step": { "id": "...", "signature": null },
      "priority": { "number": 0 },
      "agent_query_rules": [],
      "state": "passed",
      "build_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1",
      "web_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#b63254c0-3271-4a98-8270-7cfbd6c2f14e",
      "log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log",
      "raw_log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log.txt",
      "artifacts_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/artifacts",
      "command": "scripts/build.sh",
      "soft_failed": false,
      "exit_status": 0,
      "signal": null,
      "signal_reason": null,
      "broken_reason": null,
      "artifact_paths": null,
      "created_at": "2015-05-09T21:05:59.874Z",
      "scheduled_at": "2015-05-09T21:05:59.874Z",
      "runnable_at": "2015-05-09T21:06:00.000Z",
      "concurrency_wait_time_ms": null,
      "started_at": "2015-05-09T21:06:05.000Z",
      "finished_at": "2015-05-09T21:06:20.000Z",
      "expired_at": null,
      "retried": false,
      "retried_in_job_id": null,
      "retries_count": null,
      "retry_source": null,
      "retry_type": null,
      "parallel_group_index": null,
      "parallel_group_total": null,
      "matrix": null,
      "agent": null,
      "retried_by": null,
      "cluster_id": null,
      "cluster_url": null,
      "cluster_queue_id": null,
      "cluster_queue_url": null
    }
  ],
  "links": {
    "self": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs?per_page=30",
    "next": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs?after=...&per_page=30"
  }
}
```

This endpoint uses cursor-based pagination. The response body is a JSON object with an `items` array and a `links` object. Use the `next` URL from `links` to fetch the next page.

Optional [query string parameters](/docs/api#query-string-parameters):

<table>
<tbody>
  <tr>
    <th><code>state[]</code></th>
    <td>Filter by job state. Pass multiple values to OR them together (for example, <code>?state[]=passed&amp;state[]=failed</code>). Accepted values: <code>pending</code>, <code>waiting</code>, <code>waiting_failed</code>, <code>blocked</code>, <code>blocked_failed</code>, <code>unblocked</code>, <code>unblocked_failed</code>, <code>scheduled</code>, <code>assigned</code>, <code>accepted</code>, <code>running</code>, <code>passed</code>, <code>failed</code>, <code>timed_out</code>, <code>timing_out</code>, <code>canceled</code>, <code>canceling</code>, <code>skipped</code>, <code>broken</code>, <code>expired</code>, or <code>limited</code>. Note: <code>passed</code> and <code>failed</code> are API-only aliases derived from the job's exit status; the raw <code>finished</code> DB state is not accepted. A finished <code>waiter</code> job (the job type used by <a href="/docs/pipelines/configure/step-types/wait-step">wait steps</a>) always matches <code>passed</code> rather than <code>failed</code>. It never runs, so it never has an exit status. When your organization has early failure declarations enabled and configured to count promised exit statuses toward a build failing, <code>state=failed</code> also matches running script jobs that have declared a hard-failing promised exit status (a non-zero promised exit status that is not covered by the step's soft-fail rules). The job's <code>state</code> field in the response still reads <code>running</code> for these jobs. Correspondingly, <code>state=running</code> excludes those same jobs, keeping the two filters mutually exclusive.</td>
  </tr>
  <tr>
    <th><code>include_retried_jobs</code></th>
    <td>Include jobs that have been retried. Default: <code>true</code>. Set to <code>false</code> to return only the most recent attempt for each step.<p class="Docs__api-param-eg"><em>Example:</em> <code>false</code></p></td>
  </tr>
  <tr>
    <th><code>step_key</code></th>
    <td>Filter jobs by step key. Returns all jobs associated with the given step, including parallel jobs. If the key does not match any step in the build, the endpoint returns an empty list.<p class="Docs__api-param-eg"><em>Example:</em> <code>deploy</code></p></td>
  </tr>
  <tr>
    <th><code>group_key</code></th>
    <td>Filter jobs by group key. Returns all jobs belonging to the given group step. If the key does not match any group step in the build, the endpoint returns an empty list.<p class="Docs__api-param-eg"><em>Example:</em> <code>test-suite</code></p></td>
  </tr>
  <tr>
    <th><code>per_page</code></th>
    <td>How many results to return per page.<p class="Docs__api-param-eg"><em>Default:</em> <code>30</code></p><p class="Docs__api-param-eg"><em>Maximum:</em> <code>100</code></p></td>
  </tr>
  <tr>
    <th><code>after</code></th>
    <td>Return results after this cursor value. Mutually exclusive with <code>before</code>.</td>
  </tr>
  <tr>
    <th><code>before</code></th>
    <td>Return results before this cursor value. Mutually exclusive with <code>after</code>.</td>
  </tr>
</tbody>
</table>

Required scope: `read_builds`

Success response: `200 OK`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td>Invalid <code>state</code>, <code>per_page</code>, or cursor value</td>
  </tr>
</tbody>
</table>

## Get a job

Returns a single job.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}"
```

You can also use the organization-scoped route if you only have the organization slug and job UUID (without the pipeline or build):

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}"
```

```json
{
  "id": "b63254c0-3271-4a98-8270-7cfbd6c2f14e",
  "graphql_id": "Sm9iLS0tMTQ4YWQ0MzgtM2E2My00YWIxLWIzMjItNzIxM2Y3YzJhMWFi",
  "type": "script",
  "name": ":package: Build",
  "step_key": "build",
  "step": { "id": "...", "signature": null },
  "priority": { "number": 0 },
  "agent_query_rules": [],
  "state": "passed",
  "build_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1",
  "web_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#b63254c0-3271-4a98-8270-7cfbd6c2f14e",
  "log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log",
  "raw_log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log.txt",
  "artifacts_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/artifacts",
  "command": "scripts/build.sh",
  "soft_failed": false,
  "exit_status": 0,
  "signal": null,
  "signal_reason": null,
  "broken_reason": null,
  "artifact_paths": null,
  "created_at": "2015-05-09T21:05:59.874Z",
  "scheduled_at": "2015-05-09T21:05:59.874Z",
  "runnable_at": "2015-05-09T21:06:00.000Z",
  "concurrency_wait_time_ms": null,
  "started_at": "2015-05-09T21:06:05.000Z",
  "finished_at": "2015-05-09T21:06:20.000Z",
  "expired_at": null,
  "retried": false,
  "retried_in_job_id": null,
  "retries_count": null,
  "retry_source": null,
  "retry_type": null,
  "parallel_group_index": null,
  "parallel_group_total": null,
  "matrix": null,
  "agent": null,
  "retried_by": null,
  "cluster_id": null,
  "cluster_url": null,
  "cluster_queue_id": null,
  "cluster_queue_url": null
}
```

Required scope: `read_builds`

Success response: `200 OK`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>404 Not Found</code></th>
    <td><code>{ "message": "No job found" }</code></td>
  </tr>
</tbody>
</table>

## Get job diagnostics

Returns diagnostic information about a job. To see what happened while the job was starting, set `include=events` and use the organization slug and job UUID:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/diagnostics?include=events"
```

Required scope: `read_builds`

You must have permission to view the pipeline.

Success response: `200 OK`

For jobs that run on [Buildkite-hosted agents](/docs/agent/buildkite-hosted), `events.items` lists virtual machine and container events alongside recorded job events, newest first. The following example shows one item from `events.items`:

```json
{
  "uuid": null,
  "type": "hosted_agent",
  "occurred_at": "2026-12-10T00:52:01.123456Z",
  "actor": { "type": "hosted_agents", "uuid": null },
  "details": { "message": "Container started" }
}
```

Identify hosted agent events by `type: "hosted_agent"`. These events have no event UUID (`uuid` is `null`). Read `details.message` to find out what happened at `occurred_at`.

## Get job concurrency

Returns a job's [concurrency group](/docs/pipelines/configure/workflows/controlling-concurrency#concurrency-groups), concurrency limit, scheduling method, and priority. The response also lists active jobs ahead of it in that group's queue when the job is concurrency-limited.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/concurrency"
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/concurrency"
```

```json
{
  "concurrency_group": {
    "id": "018f1e2a-7c3d-7000-9b2a-1a2b3c4d5e6f",
    "key": "deploy",
    "scope": "custom",
    "cluster_id": "018f1e2a-7c3d-7000-9b2a-6c7d8e9f0a1b"
  },
  "concurrency_limit": 3,
  "concurrency_method": "ordered",
  "priority": { "number": 0 },
  "state": "limited",
  "jobs_ahead": {
    "items": [
      {
        "id": "b63254c0-3271-4a98-8270-7cfbd6c2f14e",
        "name": ":package: Build",
        "state": "running",
        "web_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#b63254c0-3271-4a98-8270-7cfbd6c2f14e",
        "pipeline_name": "my-pipeline",
        "build_number": 1,
        "current_state_since": "2015-05-09T21:06:05.000Z",
        "concurrency_limit": 7,
        "concurrency_method": "eager",
        "priority": { "number": -4 }
      }
    ],
    "order": ["scheduled_at", "position", "id"],
    "scope": "subset_of_active_jobs_ahead_within_callers_scope_and_internal_limit",
    "notice": "Submission order is not execution order. This is not a complete list of jobs holding up this job because of concurrency limits; an empty list does not establish that there are no blockers."
  }
}
```

### Response structure

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>concurrency_group</code></th>
    <td>The job's concurrency group, or <code>null</code> when the job doesn't use one. <code>scope</code> is <code>custom</code> for a group named explicitly in the step's concurrency map, or <code>step</code> for a group key generated from the step itself. <code>cluster_id</code> is <code>null</code> for an unclustered group.</td>
  </tr>
  <tr>
    <th><code>concurrency_limit</code></th>
    <td>The job's own concurrency limit, read from its step configuration at the time the job was created. <code>null</code> when the job has no concurrency group.</td>
  </tr>
  <tr>
    <th><code>concurrency_method</code></th>
    <td>The job's <a href="/docs/pipelines/configure/step-types/command-step#concurrency-attributes">scheduling method</a>, <code>ordered</code> or <code>eager</code>. If the job has a concurrency group and its step configuration is available but doesn't specify a method, the response returns <code>ordered</code>. If the job has no concurrency group or its step configuration isn't available, the response returns <code>null</code>.</td>
  </tr>
  <tr>
    <th><code>priority</code></th>
    <td>The command job's <a href="/docs/pipelines/configure/workflows/job-priority">priority</a>, even if the job has no concurrency group. <code>priority.number</code> can be positive, zero, or negative. <code>priority</code> is <code>null</code> for other job types.</td>
  </tr>
  <tr>
    <th><code>state</code></th>
    <td>The job's current <a href="/docs/pipelines/configure/defining-steps#job-states">state</a>.</td>
  </tr>
  <tr>
    <th><code>jobs_ahead</code></th>
    <td>Other active jobs ahead of this job in the concurrency group's queue. <code>items</code> is always empty unless the job's own <code>state</code> is <code>limited</code>.</td>
  </tr>
</tbody>
</table>

Each entry in `jobs_ahead.items` is in submission order, matching `jobs_ahead.order`:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>id</code></th>
    <td>The predecessor job's UUID</td>
  </tr>
  <tr>
    <th><code>name</code>, <code>state</code>, <code>web_url</code>, <code>pipeline_name</code>, <code>build_number</code></th>
    <td>Identifying details for the predecessor job. <code>name</code> falls back to the job's command, truncated to 50 characters, when the job has no name.</td>
  </tr>
  <tr>
    <th><code>current_state_since</code></th>
    <td>When the first item in the list entered its current state. <code>null</code> for every other item.</td>
  </tr>
  <tr>
    <th><code>concurrency_limit</code></th>
    <td>That predecessor job's own concurrency limit</td>
  </tr>
  <tr>
    <th><code>concurrency_method</code></th>
    <td>That predecessor job's <a href="/docs/pipelines/configure/step-types/command-step#concurrency-attributes">scheduling method</a>, <code>ordered</code> or <code>eager</code>. <code>null</code> when the job's step configuration isn't available.</td>
  </tr>
  <tr>
    <th><code>priority</code></th>
    <td>That predecessor job's <a href="/docs/pipelines/configure/workflows/job-priority">priority</a></td>
  </tr>
</tbody>
</table>

`jobs_ahead.items` is capped and filtered to jobs in pipelines the access token can view, without being refilled after filtering. `jobs_ahead.scope` and `jobs_ahead.notice` describe this: don't treat an empty `items` list as proof that nothing is blocking the job.

Required scope: `read_builds`

Success response: `200 OK`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>404 Not Found</code></th>
    <td><code>{ "message": "No job found" }</code></td>
  </tr>
</tbody>
</table>

## Create a remote desktop session

Creates connection details for a running command job on a macOS hosted agent. The response includes a short-lived access token. Use this endpoint to connect a VNC client to the job's desktop.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/vnc-session"
```

```json
{
  "endpoint": "wss://example.remote-access.invalid",
  "access_token": "<access-token>",
  "expires_at": "2026-08-19T04:30:00Z",
  "vnc": {
    "username": "<username>",
    "password": "<password>"
  }
}
```

The response includes the `Cache-Control: no-store` header.

> 🚧 Protect remote access credentials
> The response contains credentials that grant access to the running job. Don't log, cache, or persist the response.

Required scope: `write_builds`

The authenticated user must have permission to manage hosted agents for the job. [Remote access must also be active](/docs/agent/buildkite-hosted/terminal-access#deactivate-and-reactivate-remote-access-on-hosted-agents) for the Buildkite organization.

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td>The token does not have the <code>write_builds</code> scope, or the authenticated user does not have permission to manage hosted agents for the job.</td>
  </tr>
  <tr>
    <th><code>404 Not Found</code></th>
    <td>The job does not exist in the organization, or VNC access is not available for the organization.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td>The job is not a running command job on a supported macOS hosted agent.</td>
  </tr>
  <tr>
    <th><code>503 Service Unavailable</code></th>
    <td>The hosted agent provider could not create the VNC session.</td>
  </tr>
</tbody>
</table>

## Create an SSH session

Creates connection details for a running command job on a macOS or Linux hosted agent. The response includes a short-lived access token. Use this endpoint to open an interactive SSH session with the job.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/ssh-session"
```

```json
{
  "endpoint": "wss://example.remote-access.invalid",
  "access_token": "<access-token>",
  "expires_at": "2026-08-19T04:30:00Z",
  "transport": "namespace_ingress",
  "ssh": {
    "username": "<username>",
    "private_key": "<private-key>",
    "host_keys": []
  }
}
```

For a Linux hosted job, `transport` is `tcp`, and `ssh.host_keys` contains one or more SSH host public keys. Verify the job's host against these keys before completing the SSH handshake. For a macOS hosted job, `transport` remains `namespace_ingress` and `ssh.host_keys` is always an empty array. Host verification happens as part of the ingress connection.

The response includes the `Cache-Control: no-store` header.

> 🚧 Protect remote access credentials
> The response contains credentials that grant access to the running job. Don't log, cache, or persist the response.

Required scope: `write_builds`

The authenticated user must have permission to manage hosted agents for the job. [Remote access must also be active](/docs/agent/buildkite-hosted/terminal-access#deactivate-and-reactivate-remote-access-on-hosted-agents) for the Buildkite organization.

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td>The token does not have the <code>write_builds</code> scope, or the authenticated user does not have permission to manage hosted agents for the job.</td>
  </tr>
  <tr>
    <th><code>404 Not Found</code></th>
    <td>The job does not exist in the organization, or SSH access is not available for the organization.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td>The job is not a running command job on a supported macOS or Linux hosted agent.</td>
  </tr>
  <tr>
    <th><code>503 Service Unavailable</code></th>
    <td>The hosted agent provider could not create the SSH session, or could not supply valid SSH host keys for a Linux hosted job.</td>
  </tr>
</tbody>
</table>

## Cancel a job

Cancels a command job that is `scheduled`, `reserved`, `assigned`, `accepted`, or `running`. A job that hasn't started running moves straight to `canceled`. A running job moves to `canceling` while its agent stops the job, and then moves to `canceled`.

Canceling a job can cause its build to fail. Learn more in [Manually cancel a job](/docs/pipelines/configure/canceling-builds#manually-cancel-a-job).

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/cancel"
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/cancel"
```

This endpoint doesn't use a request body. The response contains the canceled job. The following example shows a job that was running when it was canceled:

```json
{
  "id": "b63254c0-3271-4a98-8270-7cfbd6c2f14e",
  "graphql_id": "Sm9iLS0tMTQ4YWQ0MzgtM2E2My00YWIxLWIzMjItNzIxM2Y3YzJhMWFi",
  "type": "script",
  "name": ":package: Build",
  "step_key": "build",
  "step": { "id": "...", "signature": null },
  "priority": { "number": 0 },
  "agent_query_rules": [],
  "state": "canceling",
  "build_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1",
  "web_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#b63254c0-3271-4a98-8270-7cfbd6c2f14e",
  "log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log",
  "raw_log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log.txt",
  "artifacts_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/artifacts",
  "command": "scripts/build.sh",
  "soft_failed": false,
  "exit_status": null,
  "signal": null,
  "signal_reason": null,
  "broken_reason": null,
  "artifact_paths": null,
  "created_at": "2015-05-09T21:05:59.874Z",
  "scheduled_at": "2015-05-09T21:05:59.874Z",
  "runnable_at": "2015-05-09T21:06:00.000Z",
  "concurrency_wait_time_ms": null,
  "started_at": "2015-05-09T21:06:05.000Z",
  "finished_at": null,
  "expired_at": null,
  "retried": false,
  "retried_in_job_id": null,
  "retries_count": null,
  "retry_source": null,
  "retry_type": null,
  "parallel_group_index": null,
  "parallel_group_total": null,
  "matrix": null,
  "agent": null,
  "retried_by": null,
  "cluster_id": null,
  "cluster_url": null,
  "cluster_queue_id": null,
  "cluster_queue_url": null
}
```

Required scope: `write_builds`

The authenticated user must have permission to cancel the job.

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td>The token does not have the <code>write_builds</code> scope, or the authenticated user does not have permission to cancel the job: <code>{ "message": "You’re not allowed to cancel this job" }</code></td>
  </tr>
  <tr>
    <th><code>404 Not Found</code></th>
    <td>The organization, pipeline, build, or job does not exist, or the job does not belong to the build.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "You can only cancel jobs that have started" }</code><br>The job is not in a state that can be canceled. For example, the job is waiting, blocked, finished, or already canceled.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "This job is already being canceled" }</code><br>The job is already <code>canceling</code>.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Only `command` jobs can be canceled" }</code><br>The job is not a command job.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "This job can't be canceled anymore" }</code><br>The job changed state while the cancellation was being processed.</td>
  </tr>
</tbody>
</table>

## Retry a job

Retries a `failed` OR `timed_out` OR a job whose step has the [manual retry after passing attribute set to true](/docs/pipelines/configure/retry#retry-attributes-manual-retry-attributes) (that is, `permit_on_passed: true`). You can only retry each `job.id` once. To retry a "second time" use the new `job.id` returned in the first retry query.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/retry"
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/retry"
```

```json
    {
      "id": "b63254c0-3271-4a98-8270-7cfbd6c2f14e",
      "graphql_id": "Sm9iLS0tMTQ4YWQ0MzgtM2E2My00YWIxLWIzMjItNzIxM2Y3YzJhMWFi",
      "type": "script",
      "name": ":package:",
      "step_key": "package",
      "agent_query_rules": ["*"],
      "state": "scheduled",
      "build_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1",
      "web_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#b63254c0-3271-4a98-8270-7cfbd6c2f14e",
      "log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log",
      "raw_log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log.txt",
      "artifacts_url": "",
      "command": "scripts/build.sh",
      "soft_failed": false,
      "exit_status": 0,
      "artifact_paths": "",
      "agent": null,
      "created_at": "2015-05-09T21:05:59.874Z",
      "scheduled_at": "2015-05-09T21:05:59.874Z",
      "runnable_at": null,
      "concurrency_wait_time_ms": null,
      "started_at": null,
      "finished_at": null,
      "retried": false,
      "retried_in_job_id": null,
      "retries_count": 1,
      "retry_type": null,
      "parallel_group_index": null,
      "parallel_group_total": null,
      "priority": { "number": 0 }
    }
```

Required scope: `write_builds`

Success response: `200 OK`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td><code>{ "message": "Only failed, timed out or canceled jobs can be retried" }</code></td>
  </tr>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td><code>{ "message": "This job can't be retried because the build has reached its maximum lifetime" }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Jobs from canceled builds cannot be retried" }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "This job can't be retried because this build was triggered by a synchronous trigger step in a canceled build" }</code></td>
  </tr>
</tbody>
</table>

## Reprioritize a job

Reprioritizes a job by changing its [priority value](/docs/pipelines/configure/workflows/job-priority). This affects the order in which jobs are picked up by agents. To raise a job to the highest priority in its queue from the Buildkite interface, see [Promoting a job to the highest priority](/docs/pipelines/configure/workflows/job-priority#promoting-a-job-to-the-highest-priority).

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/reprioritize" \
  -H "Content-Type: application/json" \
  -d '{"priority": 5}'
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/reprioritize" \
  -H "Content-Type: application/json" \
  -d '{"priority": 5}'
```

```json
    {
      "id": "b63254c0-3271-4a98-8270-7cfbd6c2f14e",
      "graphql_id": "Sm9iLS0tMTQ4YWQ0MzgtM2E2My00YWIxLWIzMjItNzIxM2Y3YzJhMWFi",
      "type": "script",
      "name": ":package:",
      "step_key": "package",
      "agent_query_rules": ["*"],
      "state": "scheduled",
      "build_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1",
      "web_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#b63254c0-3271-4a98-8270-7cfbd6c2f14e",
      "log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log",
      "raw_log_url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log.txt",
      "artifacts_url": "",
      "command": "scripts/build.sh",
      "soft_failed": false,
      "exit_status": 0,
      "artifact_paths": "",
      "agent": null,
      "created_at": "2015-05-09T21:05:59.874Z",
      "scheduled_at": "2015-05-09T21:05:59.874Z",
      "runnable_at": null,
      "concurrency_wait_time_ms": null,
      "started_at": null,
      "finished_at": null,
      "retried": false,
      "retried_in_job_id": null,
      "retries_count": 0,
      "retry_type": null,
      "parallel_group_index": null,
      "parallel_group_total": null,
      "priority": { "number": 5 }
    }
```

Required [request body properties](/docs/api#request-body-properties):

<table>
<tbody>
  <tr>
    <th><code>priority</code></th>
    <td>An integer value representing the job's priority. Higher values indicate higher priority.<br><em>Example: 5</em></td>
  </tr>
</tbody>
</table>

Required scope: `write_builds`

If the job's cluster is set to [restrict job reprioritization to cluster maintainers](/docs/pipelines/security/clusters/manage#restrict-job-reprioritization-to-cluster-maintainers), the authenticated user must also be a maintainer of that cluster or a Buildkite organization administrator. This setting doesn't apply to a job that isn't assigned to a cluster, which only requires pipeline **Build** access to reprioritize.

Success response: `200 OK`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td><code>{ "message": "Priority must be an integer" }</code></td>
  </tr>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td><code>{ "message": "You don’t have the required permissions for this cluster. Contact a cluster maintainer or organization administrator." }</code></td>
  </tr>
</tbody>
</table>

## Unblock a job

Unblocks a build's "Block pipeline" job. The job's `unblockable` property indicates whether it is able to be unblocked, and the `unblock_url` property points to this endpoint.

A manual job's response also includes a `prompt` field, containing the persisted prompt text from the step's `prompt` attribute, or `null` if the step didn't set one. The `web_url` field is populated with a link to the build's approval dialog only while the job is `blocked`; it's `null` in every other state. This is separate from `unblock_url`, which calls this REST endpoint directly instead of opening the dialog in a browser. Both fields appear wherever a manual job is returned, including [listing](#list-jobs) or [getting](#get-a-job) a job, or a job embedded in a [build](/docs/apis/rest-api/builds#get-a-build).

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/unblock" \
  -H "Content-Type: application/json" \
  -d '{
    "fields": {
      "name": "Liam Neeson",
      "email": "liam@evilbatmanvillans.com"
    }
  }'
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/unblock" \
  -H "Content-Type: application/json" \
  -d '{
    "fields": {
      "name": "Liam Neeson",
      "email": "liam@evilbatmanvillans.com"
    }
  }'
```

```json
{
  "id": "ded35de2-7de0-4da8-8daa-b4ce0b7f1064",
  "graphql_id": "Sm9iLS0tZGM5YTg5MmQtM2I5Ny00MzgyLWEzYzItNWJhZmU5M2RlZWI1",
  "type": "manual",
  "label": "Deploy",
  "state": "unblocked",
  "prompt": null,
  "web_url": null,
  "unblocked_by": {
    "id": "cfbb422f-2e4a-41b5-86f0-59e813b3d6e2",
    "graphql_id": "VXNlci0tLTBmYTQzYjY2LWI5N2YtNDc0Yi04Y2YxLWIxMzQ5NWIxYjRjMQ==",
    "name": "Liam Neeson",
    "email": "liam@evilbatmanvillans.com",
    "avatar_url": "https://www.gravatar.com/avatar/e14f55d3f939977cecbf51b64ff6f861",
    "created_at": "2015-05-09T21:05:59.874Z"
  },
  "unblocked_at": "2015-05-09T21:06:10.264Z",
  "unblockable": false,
  "unblock_url": "https://buildkite.com/my-great-org/my-pipeline/builds/1#ded35de2-7de0-4da8-8daa-b4ce0b7f1064"
}
```

Optional [request body properties](/docs/api#request-body-properties):

<table>
<tbody>
  <tr>
    <th><code>unblocker</code></th>
    <td>The user id of the person activating the job.<br><em>Default value: the user making the API request</em>.</td>
  </tr>
  <tr>
    <th><code>fields</code></th>
    <td>The values for the <a href="/docs/pipelines/configure/step-types/block-step#block-step-attributes">block step's fields</a>.<br>
    <p class="Docs__api-param-eg"><em>Example:</em> <code>{"release-name": "Flying Dolpin"}</code></p></td>
  </tr>
</tbody>
</table>

Required scope: `write_builds`

Success response: `200 OK`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td><code>{ "message": "This job type cannot be unblocked" }</code></td>
  </tr>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td><code>{ "message": "This job can't be unblocked because the build has reached its maximum lifetime" }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Unblocker is not a valid user id for this organization"}</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Jobs from canceled builds cannot be unblocked" }</code></td>
  </tr>
</tbody>
</table>

## Get a job's log output

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/log"
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/log"
```

```json
{
  "url": "https://api.buildkite.com/v2/organizations/my-great-org/pipelines/my-pipeline/builds/1/jobs/b63254c0-3271-4a98-8270-7cfbd6c2f14e/log",
  "content": "This is the job's log output",
  "size": 28,
  "header_times": [1563337899810051000,1563337899811015000,1563337905336878000,1563337906589603000,156333791038291900]
}
```

Required scope: `read_build_logs`

Success response: `200 OK`

Alternative formats (using `Accept` header or file extension):

<table>
<tbody>
  <tr>
    <th><code>text/plain</code></th>
    <th><code>.txt</code></th>
    <td>The job's raw log content</td>
  </tr>
  <tr>
    <th><code>text/html</code></th>
    <th><code>.html</code></th>
    <td>The job's log content as rendered by <a href="http://buildkite.github.io/terminal-to-html/">Terminal</a></td>
  </tr>
</tbody>
</table>

### Download the full job log

Wait for the job to finish before downloading the full log. For a running job, the download includes only the output stored so far.

To save the raw log to `job.log`, set `TOKEN` to an [API access token](/docs/apis/managing-api-tokens) with the `read_build_logs` scope. Replace `{org.slug}` and `{job.id}` with your organization slug and job ID:

```bash
curl --fail --output job.log \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: text/plain" \
  "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/log"
```

The `Accept: text/plain` header requests the raw log without the JSON wrapper. If you only need the most recent output, [request the log tail](#get-a-jobs-log-output-get-a-log-tail-using-a-range-request) instead.

### Get log size without downloading

Use `HEAD` instead of `GET` to retrieve the byte size of a job log without downloading its content. This is useful for monitoring log growth or checking whether new output is available.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -I "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/log"
```

You can also use the build-scoped route:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -I "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/log"
```

A successful response has no body and includes:

- `Content-Length`: the total size of the raw stored log bytes
- `Accept-Ranges: bytes`: indicates that suffix byte range requests are supported

Required scope: `read_build_logs`

Success response: `200 OK`

### Get a log tail using a range request

To retrieve only the last _N_ bytes of a job log, send a `GET` request with `Accept: text/plain` and a `Range: bytes=-N` header. This avoids downloading the entire log when you only need the most recent output.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -H "Accept: text/plain" \
  -H "Range: bytes=-100" \
  "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/log"
```

Range requests are only supported with `Accept: text/plain`. Only suffix ranges (`bytes=-N`) are supported. Explicit start-end ranges and multipart ranges are not supported. The response body contains the raw stored bytes without UTF-8 normalization, so `Content-Length` reflects the exact number of bytes returned.

A successful partial response includes:

- `Accept-Ranges: bytes`
- `Content-Range`: the byte range returned and total log size (for example, `bytes 900-999/1000`)
- `Content-Length`: the number of bytes in the response body

Required scope: `read_build_logs`

Success response: `206 Partial Content`

Error responses:

<table>
<tbody>
  <tr>
    <th><code>400 Bad Request</code></th>
    <td>Range request sent without <code>Accept: text/plain</code>, or an unsupported range form such as an explicit start-end range (<code>bytes=500-1000</code>), a multipart range, or a zero-byte suffix (<code>bytes=-0</code>)</td>
  </tr>
  <tr>
    <th><code>416 Range Not Satisfiable</code></th>
    <td>The suffix range cannot be satisfied because the job log is empty</td>
  </tr>
</tbody>
</table>

## Delete a job's log output

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/log"
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/log"
```

Required scope: `write_build_logs`

Success response: `204 No Content`

## Get a job's environment variables

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/jobs/{job.id}/env"
```

You can also use the build-scoped route if you have the pipeline slug and build number:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{pipeline.slug}/builds/{build.number}/jobs/{job.id}/env"
```

```json
{
  "env": {
    "CI": "true",
    "BUILDKITE": "true",
    "BUILDKITE_TAG": "",
    "BUILDKITE_REPO": "git@github.com:my-great-org/my-repo.git",
    "BUILDKITE_BRANCH": "main",
    "BUILDKITE_COMMIT": "a65572555600c07c7ee79a2bd909220e1ca5485b",
    "BUILDKITE_JOB_ID": "bde076a8-bc2c-4fda-9652-10220a56d638",
    "BUILDKITE_COMMAND": "buildkite-agent pipeline upload",
    "BUILDKITE_MESSAGE": "\:llama\:",
    "BUILDKITE_BUILD_ID": "c4e312cb-e734-4f0a-a5bd-1cac2535c57e",
    "BUILDKITE_BUILD_URL": "https://buildkite.com/my-great-org/my-pipeline/builds/15",
    "BUILDKITE_AGENT_NAME": "ci-1",
    "BUILDKITE_COMMAND": "buildkite-agent pipeline upload",
    "BUILDKITE_BUILD_NUMBER": "15",
    "BUILDKITE_ORGANIZATION_SLUG": "my-great-org",
    "BUILDKITE_PIPELINE_SLUG": "my-pipeline",
    "BUILDKITE_PULL_REQUEST": "false",
    "BUILDKITE_BUILD_CREATOR": "Keith Pitt",
    "BUILDKITE_REPO_SSH_HOST": "github.com",
    "BUILDKITE_ARTIFACT_PATHS": "",
    "BUILDKITE_PIPELINE_PROVIDER": "github",
    "BUILDKITE_BUILD_CREATOR_EMAIL": "keith@buildkite.com",
    "BUILDKITE_AGENT_META_DATA_LOCAL": "true"
  }
}
```

Required scope: `read_job_env`

Success response: `200 OK`

Alternative formats (using `Accept` header or file extension):

<!-- vale off -->
<table>
<tbody>
  <tr>
    <th><code>text/plain</code></th>
    <th><code>.txt</code></th>
    <td>The job's environment in a <code>KEY=VALUE</code> format suitable for parsing by tools such as <a href="https://github.com/bkeepers/dotenv">dotenv</a></td>
  </tr>
</tbody>
</table>
<!-- vale on -->
