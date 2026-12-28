---
toc: true
---

# Stacks API

A _stack_ is a controller that monitors a [self-hosted queue](/docs/agent/queues) in Buildkite Pipelines and starts agents on demand to run scheduled jobs. For example, the [Agent Stack for Kubernetes](/docs/agent/self-hosted/agent-stack-k8s) creates Kubernetes Jobs to run Buildkite jobs.

Use the Stacks API to build a custom controller in any language and decide how to run jobs on your own infrastructure, such as virtual machines or containers.

## Authentication

Every Stacks API request requires an [agent token](/docs/agent/self-hosted/tokens) in the `Authorization` header:

```text
Authorization: Token <agent-token-value>
```

Manage agent tokens ([prefixed with `bkct_`](/docs/platform/security/tokens#supported-buildkite-tokens-agent-tokens)) on your cluster's **Agent Tokens** page. The `curl` examples read the controller's agent token from a shell variable named `BUILDKITE_CLUSTER_AGENT_TOKEN`.

If you use a [scoped agent token](/docs/agent/self-hosted/scoped-agent-tokens), grant `operate_stacks` to the controller. To run jobs with job acquisition tokens, the same agent token also needs access to the target queue, `run_jobs`, and any permissions the jobs require.

Keep the long-lived agent token in the controller. Give each ephemeral agent a short-lived [job acquisition token](/docs/agent/self-hosted/job-acquisition-tokens) as `BUILDKITE_AGENT_TOKEN` so it can acquire only its assigned job.

## Run jobs with a stack

To run command jobs with ephemeral agents, [register the stack](#register-a-stack) and repeat the following steps in your controller:

1. [List scheduled jobs](#list-scheduled-jobs-metadata-only) for the queue. If `cluster_queue.dispatch_paused` is `true`, keep polling without starting new jobs.
1. [Reserve the jobs](#reserve-jobs) you plan to run. Continue only with job UUIDs in `reserved`.
1. When capacity is available, [request a job acquisition token](#issue-job-acquisition-tokens) for each reserved job immediately before starting its agent.
1. [Start each agent](#issue-job-acquisition-tokens-start-an-agent-with-a-job-acquisition-token) with the token and its matching `job_uuid`. Skip jobs listed in `not_issued`.

## Endpoint summary

| Method | Path | Description |
| --- | --- | --- |
| POST | `/v3/stacks/register` | [Register a stack](#register-a-stack) |
| POST | `/v3/stacks/:key/deregister` | [De-register a stack](#de-register-a-stack) |
| GET | `/v3/stacks/:key/scheduled-jobs` | [List scheduled jobs](#list-scheduled-jobs-metadata-only) |
| PUT | `/v3/stacks/:key/scheduled-jobs/batch-reserve` | [Reserve jobs](#reserve-jobs) |
| POST | `/v3/stacks/:key/job-acquisition-tokens` | [Issue job acquisition tokens](#issue-job-acquisition-tokens) |
| GET | `/v3/stacks/:key/jobs/:id` | [Get a job](#get-a-job-env-plus-command) |
| POST | `/v3/stacks/:key/jobs/get-states` | [Get job states](#get-job-states) |
| POST | `/v3/stacks/:key/jobs/:id/finish` | [Finish a job](#finish-a-job) |
| POST | `/v3/stacks/:key/notifications` | [Create stack notifications](#create-stack-notifications) |

## Register a stack

Register a stack `key` before calling any other Stacks API endpoint. You can register the stack once or each time the controller starts. Repeating the request with the same key updates the existing stack.

Set `queue_key` to the self-hosted queue the stack plans to serve. Registration requires this field but doesn't restrict the stack to that queue.

The number of active stacks per organization is limited, and each stack is subject to per-stack rate limits.

Request payload:

| Field       | Type             | Required | Description                                         |
| ----------- | ---------------- | -------- | --------------------------------------------------- |
| `key`       | string           | Yes      | Unique identifier for the stack in the org. Alphanumeric characters, underscores, and dashes only. Maximum 80 bytes. |
| `type`      | string           | Yes      | Type of stack: `kubernetes`, `elastic`, or `custom`. Third-party stacks should use `custom`. |
| `queue_key` | string           | Yes      | Self-hosted queue key the stack plans to serve. Use `__default__` for the cluster's default queue. |
| `metadata`  | key-value object | Yes      | Additional metadata for the stack. Must be a flat object with string keys (maximum 64 characters) and string values (maximum 256 characters). Maximum 100 keys. |

Example:

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "https://agent.buildkite.com/v3/stacks/register" \
  -d '{
    "key": "my-kubernetes-stack",
    "type": "kubernetes",
    "queue_key": "default",
    "metadata": {
      "version": "1.0.0",
      "region": "us-east-1"
    }
  }'
```

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "organization_uuid": "12345678-abcd-ef01-2345-6789abcdef01",
  "key": "my-kubernetes-stack",
  "type": "kubernetes",
  "cluster_queue_key": "default",
  "metadata": {
    "version": "1.0.0",
    "region": "us-east-1"
  },
  "last_connected_on": "2025-10-01T12:00:00.000Z",
  "state": "connected"
}
```

Success response: `201 Created` (new stack) or `200 OK` (existing stack updated)

## De-register a stack

When the controller stops, de-register the stack so it no longer counts toward your organization's active stack limit.

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -X POST "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/deregister"
```

Success response: `204 No Content`

## List scheduled jobs (Metadata only)

Retrieve metadata for jobs scheduled on the specified queue. If `cluster_queue.dispatch_paused` is `true`, the queue is paused. The controller must not start new jobs until the queue resumes.

Listing jobs doesn't claim them. The same job can appear in successive responses while it remains scheduled and unreserved. To avoid starting multiple agents for the same job, [reserve the job](#reserve-jobs) before starting an agent.

> 📘 Queue connection status
> Polling this endpoint keeps the associated queue's status set to **Connected** in the Buildkite Pipelines interface. If a stack stops polling for more than approximately five to six minutes, the queue's status changes to **Disconnected**. Learn more in [Queue connection status](/docs/agent/queues/managing#queue-connection-status).

Query parameters:

| Parameter   | Type    | Required | Description                                        |
| ----------- | ------- | -------- | -------------------------------------------------- |
| `queue_key` | string  | Yes      | Filter jobs by queue key                           |
| `limit`     | integer | No       | Maximum number of jobs to return, max 1000         |
| `after`     | string  | No       | Cursor for pagination (from previous `end_cursor`) |

The API returns jobs ordered by `scheduled_at` (oldest first). Use the `page_info.end_cursor` value from the response in the `after` parameter to fetch the next page. When `page_info.has_next_page` is `false`, you've reached the end of results.

> 📘 Paginating scheduled jobs
> The results aren't a snapshot. New jobs can appear before the current cursor, so `has_next_page: false` doesn't mean you've seen every scheduled job.
> On busy queues, fetch the first page or first few pages, use `scheduled-jobs/batch-reserve` to reserve the jobs you plan to run, then poll again from the first page. Reserved jobs no longer appear in the results while the reservation is active.

Example:

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -X GET "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/scheduled-jobs?queue_key=default&limit=10"
```

```json
{
  "jobs": [
    {
      "id": "01234567-89ab-cdef-0123-456789abcdef",
      "priority": 1,
      "agent_query_rules": ["test=a"],
      "scheduled_at": "2023-10-01T12:00:00.000Z",
      "pipeline": {
        "slug": "my-pipeline",
        "uuid": "pipeline-uuid"
      },
      "build": {
        "number": 123,
        "branch": "main",
        "uuid": "build-uuid"
      },
      "step": {
        "key": "test"
      }
    }
  ],
  "page_info": {
    "has_next_page": false,
    "end_cursor": "base64-encoded-string-or-null"
  },
  "cluster_queue": {
    "id": "queue-id",
    "dispatch_paused": false
  }
}
```

> 📘
> The `pipeline`, `build`, and `step` values are nested objects of key/value pairs. All nested objects are always present in the response, even when their values are `null`. The `end_cursor` field in `page_info` can be a base64-encoded string or `null`.

Success response: `200 OK`

## Get a job (Env + command)

In some cases, the job metadata returned from the API above isn't sufficient to make a full scheduling decision. In such cases, you can use this API to get the full payload data of a job individually. Specifically, the job payload data contains `env` and `command`. Due to the dynamic nature of Buildkite pipelines, these two fields can often grow to above 100KB.

It's useful when you want to make scheduling decisions based on in-depth analysis of a job.

```bash
JOB_UUID="01234567-89ab-cdef-0123-456789abcdef"
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -X GET "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/jobs/$JOB_UUID"
```

```json
{
  "id": "01234567-89ab-cdef-0123-456789abcdef",
  "env": {
    "BUILDKITE_JOB_ID": "01234567-89ab-cdef-0123-456789abcdef",
    "BUILDKITE_BUILD_NUMBER": "123"
  },
  "command": "echo Hello 👋"
}
```

Success response: `200 OK`

## Reserve jobs

Reserve one or more scheduled jobs. A successful request can reserve some, all, or none of the requested jobs. Only start agents for job UUIDs in `reserved`. Another stack might have reserved a job in `not_reserved`, or the job might no longer be scheduled.

Repeat the request to extend a reservation. If the reservation expires before an agent acquires the job, the job can appear in the scheduled jobs list again.

If your controller tracks jobs in persistent storage to prevent duplicate starts, it can skip this endpoint only when it doesn't use job acquisition tokens. The controller must reserve each job before requesting a token for it.

Request payload:

| Field                        | Type          | Required | Description                     |
| ---------------------------- | ------------- | -------- | ------------------------------- |
| `job_uuids`                  | array[string] | Yes      | Array of job UUIDs to reserve (maximum 1,000) |
| `reservation_expiry_seconds` | integer       | No       | Reservation duration in seconds. Defaults to 900 (15 minutes). Maximum 3,600 (1 hour). |

Example:

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -X PUT "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/scheduled-jobs/batch-reserve" \
  -d '{
    "job_uuids": [
      "01234567-89ab-cdef-0123-456789abcdef",
      "fedcba98-7654-3210-fedc-ba9876543210"
    ],
    "reservation_expiry_seconds": 1800
  }'
```

```json
{
  "reserved": [
    "01234567-89ab-cdef-0123-456789abcdef",
    "fedcba98-7654-3210-fedc-ba9876543210"
  ],
  "not_reserved": []
}
```

Success response: `200 OK`

## Issue job acquisition tokens

A _job acquisition token_ (JAT) is a short-lived credential that allows an ephemeral agent to register with Buildkite and acquire one specific job. Use job acquisition tokens to prevent the agent workload from accessing the long-lived [agent token](/docs/agent/self-hosted/tokens) held by the stack controller.

The stack must [reserve a job](#reserve-jobs) before requesting a JAT for it. Request the JAT after execution capacity is available and immediately before starting the workload. By default, each token expires 15 minutes after issuance. Use `token_lifetime_seconds` to request a lifetime of up to one hour. The token expires earlier if the job reservation expires first.

Request payload:

| Field                    | Type          | Required | Description                                                  |
| ------------------------ | ------------- | -------- | ------------------------------------------------------------ |
| `job_uuids`              | array[string] | Yes      | Array of reserved job UUIDs to issue tokens for (maximum 1,000) |
| `token_lifetime_seconds` | integer       | No       | Token lifetime in seconds. Defaults to 900 (15 minutes). Minimum 1, maximum 3,600 (1 hour). |

Example:

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/job-acquisition-tokens" \
  -d '{
    "job_uuids": [
      "01234567-89ab-cdef-0123-456789abcdef"
    ]
  }'
```

```json
{
  "job_acquisition_tokens": [
    {
      "job_uuid": "01234567-89ab-cdef-0123-456789abcdef",
      "job_acquisition_token": "bkjat_<opaque-token>",
      "expires_at": "2026-08-20T00:15:00Z"
    }
  ],
  "not_issued": []
}
```

Success response: `201 Created`

A request can succeed for only some jobs. Buildkite does not issue a token if the job doesn't exist, isn't reserved by the stack, is outside the stack's cluster, has an expired reservation, or isn't a command job. Match each result to its job using `job_uuid`, rather than its position in the array. Do not start a workload for a job listed in `not_issued`.

### Start an agent with a job acquisition token

Pass the JAT to the agent as `BUILDKITE_AGENT_TOKEN`, and set `BUILDKITE_AGENT_ACQUIRE_JOB` to the corresponding job UUID:

```bash
export BUILDKITE_AGENT_TOKEN='bkjat_<opaque-token>'
export BUILDKITE_AGENT_ACQUIRE_JOB='01234567-89ab-cdef-0123-456789abcdef'
exec buildkite-agent start
```

The `BUILDKITE_AGENT_ACQUIRE_JOB` environment variable puts the agent in [single-job acquisition mode](/docs/agent/cli/reference/start#run-a-single-job). Buildkite validates the JAT during registration and returns an agent session that can acquire only the specified job. Buildkite also checks that the agent token used to issue the JAT is still active and applies its expiration and IP restrictions. The agent disconnects after the job finishes.

Treat job acquisition tokens as bearer credentials. Don't log them or include them in persistent workload definitions. In a multi-container workload, inject the JAT only into the container running the Buildkite agent. Don't expose it to checkout, command, or sidecar containers.

Retry network errors, `429 Too Many Requests` responses, and `5xx` responses using bounded exponential backoff with jitter. Honor the `Retry-After` header when present. Don't retry other `4xx` responses without changing the request.

## Get job states

Retrieve the current state of multiple jobs. This is useful when a stack is provisioning infrastructure for a job and the job is cancelled before the infrastructure is ready. A stack can choose to decommission infrastructure proactively to save cost.

This API is also helpful to inform a stack when a job's responsibility can be safely shifted to the running agent.

This API uses `POST` method for batch data loading.

Request payload:

| Field       | Type          | Required | Description                          |
| ----------- | ------------- | -------- | ------------------------------------ |
| `job_uuids` | array[string] | Yes      | Array of job UUIDs to get states for (maximum 1,000) |

Example:

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/jobs/get-states" \
  -d '{
    "job_uuids": [
      "01234567-89ab-cdef-0123-456789abcdef",
      "fedcba98-7654-3210-fedc-ba9876543210"
    ]
  }'
```

```json
{
  "states": {
    "01234567-89ab-cdef-0123-456789abcdef": "scheduled",
    "fedcba98-7654-3210-fedc-ba9876543210": "running"
  }
}
```

Success response: `200 OK`

## Finish a job

Mark a job as finished when the stack cannot or will not execute it, or when it has completed successfully without spawning an agent. In some situations, an agent cannot be spawned due to infrastructure or other issues. In this case, for each job, a stack can call this API at most once to finish the job with details.

This is a critical API to shorten the feedback cycle to end users. For example, in the Kubernetes stack, if a pod has an image pull issue, the k8s stack uses this API to fail a job with feedback.

A job that is finished with this approach will have a special notification on the Buildkite Build page.

Request payload:

| Field         | Type    | Required | Description                                                                                            |
| ------------- | ------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `exit_status` | integer | No       | Exit status code for the job. Defaults to -1 if not provided. Use 0 to indicate successful completion. |
| `detail`      | string  | Yes      | Description of why the job finished (max 4KB)                                                          |

Example:

```bash
JOB_UUID="01234567-89ab-cdef-0123-456789abcdef"
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/jobs/$JOB_UUID/finish" \
  -d '{
    "exit_status": -1,
    "detail": "Stack failed to start agent: insufficient resources"
  }'
```

Success response: `200 OK`

### Retry attributes

If you have [retry attributes](/docs/pipelines/configure/retry) configured on a step, be aware that these will apply to and affect a job that finished with an `exit_status` of `-1` (for example, a failure), or if the Buildkite platform generates a `signal_reason` of `stack_error` for this job, or both.

If your pipeline has numerous steps with retry attributes, and many of their jobs happen to fail, this could result in all of these jobs undergoing automatic retries.

To prevent this issue from occurring, in each of these steps' [automatic retry attributes](/docs/pipelines/configure/retry#retry-attributes-automatic-retry-attributes), set the `signal_reason` to `stack_error`, with a `limit` value of `0`, which prevents the job from being automatically retried when its associated attribute conditions are met. For example:

```yaml
steps:
  - label: "Tests"
    command: "tests.sh"
    retry:
      automatic:
        - exit_status: -1
          signal_reason: stack_error
          limit: 0
        - exit_status: "*"
          limit: 2
```

## Create stack notifications

In situations when a stack may take more than a few seconds to provision infrastructure for a job, or when the stack is waiting for some external conditions to be satisfied, a stack can give short textual notifications to the Buildkite Build page. This can help with visibility and debugging.
A notification `detail` can be a short string. A job cannot have more than 100 stack notifications, so a stack should use this API judiciously.

This endpoint supports batch creation of notifications for multiple jobs. You can send up to 1000 notifications in a single request.

### Request payload

| Field           | Type          | Required | Description                                          |
| --------------- | ------------- | -------- | ---------------------------------------------------- |
| `notifications` | array[object] | Yes      | Array of notification objects (max 1000 per request) |

Each notification object:

| Field       | Type   | Required | Description                                   |
| ----------- | ------ | -------- | --------------------------------------------- |
| `job_uuid`  | string | Yes      | UUID of the job to attach the notification to |
| `detail`    | string | Yes      | Short notification message (max length 256)   |
| `timestamp` | string | No       | ISO 8601 timestamp (defaults to current time) |

### Constraints

- Maximum 1000 notifications per request
- Maximum 100 notifications per job
- `detail` must not be empty and cannot exceed 256 characters
- `timestamp` cannot be in the future or before job creation time
- Notifications cannot be sent for jobs that finished more than 300 seconds ago

```bash
curl -H "Authorization: Token $BUILDKITE_CLUSTER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "https://agent.buildkite.com/v3/stacks/my-kubernetes-stack/notifications" \
  -d '{
    "notifications": [
      {
        "job_uuid": "01234567-89ab-cdef-0123-456789abcdef",
        "detail": "Pod is starting up"
      },
      {
        "job_uuid": "fedcba98-7654-3210-fedc-ba9876543210",
        "detail": "Waiting for resources",
        "timestamp": "2023-10-01T12:00:00.000Z"
      }
    ]
  }'
```

Response example with partial success:

```json
{
  "errors": [
    {
      "error": "detail is required",
      "indexes": [2]
    },
    {
      "error": "job stack notification count exceeded",
      "indexes": [5]
    }
  ]
}
```

Success response: `200 OK`

The response includes an `errors` array. Each error object contains:

- `error`: Description of the validation failure
- `indexes`: Array of notification indexes (0-based) that failed with this error

Valid notifications are created even if some fail validation. An empty `errors` array indicates all notifications were created successfully.

## Rate limiting

Rate limits apply per stack, scoped to the combination of organization, cluster, and stack key. Most endpoints have an independent scope. Endpoints with the same scope share a limit. Rate limits use a one-second sliding window.

Every response includes these headers:

| Header | Description |
| --- | --- |
| `RateLimit-Scope` | The rate limit scope for this endpoint |
| `RateLimit-Limit` | Maximum requests allowed per window |
| `RateLimit-Remaining` | Requests remaining in the current window |
| `RateLimit-Reset` | Seconds until the rate limit window resets |

Default rate limits per endpoint:

| Endpoint | Scope | Default limit (requests/second) |
| --- | --- | --- |
| List scheduled jobs | `list-scheduled-jobs` | 10 |
| Reserve jobs | `batch-reserve` | 10 |
| Get a job | `show-job` | 1,000 |
| Get job states | `batch-load-job-states` | 20 |
| Finish a job | `finish-job` | 100 |
| Create stack notifications | `stack-notification` | 200 |
| De-register and issue job acquisition tokens | `default` | 10 |

When the rate limit is exceeded, the API returns `429 Too Many Requests`:

```json
{
  "message": "You have exceeded your API rate limit. Please wait 1 seconds before making more requests.",
  "scope": "list-scheduled-jobs",
  "limit": 10,
  "current": 11,
  "reset": 1
}
```

## Error responses

All error responses return a JSON object with a `message` field:

```json
{
  "message": "Description of the error"
}
```

Common error codes:

| Status | Meaning |
| --- | --- |
| `400 Bad Request` | Invalid parameters (for example, `job_uuids` is not an array or `limit` is not a positive integer) |
| `401 Unauthorized` | Missing, invalid, or expired token |
| `403 Forbidden` | Stack limit exceeded for the organization |
| `404 Not Found` | Stack, job, or self-hosted queue not found |
| `422 Unprocessable Entity` | Validation failure (for example, missing required fields during registration) |
| `429 Too Many Requests` | Rate limit exceeded |
| `503 Service Unavailable` | Organization is temporarily unavailable |
