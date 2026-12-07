# Execution traces API

The execution traces API returns the [OpenTelemetry](/docs/pipelines/configure/tests/test-collection/opentelemetry) trace recorded for a single test execution. Use it to find out where the time went in an execution, rolled up by category and ranked by the spans that spent it.

The slowest spans are ranked by _self time_, and the category rollup is ordered by it. A span's self time is its duration less the time when at least one of its child spans was running. Overlapping child spans are counted once, and any part of a child span that runs past its parent is ignored. This means outer spans aren't credited with work they only waited on.

> 📘 OpenTelemetry trace ingestion required
> Traces are only available for Buildkite organizations that send test results to Buildkite Test Engine using [OpenTelemetry](/docs/pipelines/configure/tests/test-collection/opentelemetry). Sending child spans is subject to your plan's trace ingestion limits. To compare spans across many executions, use the [span aggregates API](/docs/apis/rest-api/test-engine/span-aggregates).

## Get the trace for an execution

Returns the trace for an execution in a test suite. The `{suite.slug}` can be the suite's slug or UUID, and the `{execution.id}` is the execution's UUID (a UUIDv7).

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/executions/{execution.id}/trace?view=full"
```

```json
{
  "execution_id": "019ee6f7-1a2b-7c3d-8e4f-000000000001",
  "run_id": "019ee6f6-9f8e-7d6c-8b5a-000000000002",
  "test_id": "01867216-8478-7fde-a55a-0300f88bb49b",
  "test_name": "User#email is correctly formatted",
  "location": "./spec/models/user_spec.rb:42",
  "result": "passed",
  "duration": 0.412,
  "created_at": "2026-11-30T03:14:08.004Z",
  "url": "https://api.buildkite.com/v2/analytics/organizations/acme-inc/suites/example-suite/executions/019ee6f7-1a2b-7c3d-8e4f-000000000001/trace",
  "web_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b?execution_id=019ee6f7-1a2b-7c3d-8e4f-000000000001",
  "view": "full",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "trace_status": "ok",
  "span_count": 3,
  "truncated": false,
  "trace_duration_ns": 412000000,
  "categories": [
    {
      "category": "sql",
      "span_count": 1,
      "duration_ns": 180000000,
      "self_time_ns": 180000000
    },
    {
      "category": "http",
      "span_count": 1,
      "duration_ns": 140000000,
      "self_time_ns": 140000000
    },
    {
      "category": "test",
      "span_count": 1,
      "duration_ns": 412000000,
      "self_time_ns": 92000000
    }
  ],
  "slowest_spans": [
    {
      "span_id": "b7ad6b7169203331",
      "parent_span_id": "00f067aa0ba902b7",
      "name": "SELECT users",
      "kind": "SPAN_KIND_CLIENT",
      "service_name": "example-app",
      "scope_name": "OpenTelemetry::Instrumentation::PG",
      "category": "sql",
      "badge": "SQL",
      "label": "SELECT users",
      "detail": null,
      "started_at": "2026-11-30T03:14:07.150Z",
      "duration_ns": 180000000,
      "self_time_ns": 180000000,
      "error": false,
      "status_message": null
    },
    {
      "span_id": "c3d9f1e2a4b56789",
      "parent_span_id": "00f067aa0ba902b7",
      "name": "GET",
      "kind": "SPAN_KIND_CLIENT",
      "service_name": "example-app",
      "scope_name": "OpenTelemetry::Instrumentation::Net::HTTP",
      "category": "http",
      "badge": "HTTP",
      "label": "GET api.example.com",
      "detail": "https://api.example.com/v1/verify",
      "started_at": "2026-11-30T03:14:07.340Z",
      "duration_ns": 140000000,
      "self_time_ns": 140000000,
      "error": false,
      "status_message": null
    },
    {
      "span_id": "00f067aa0ba902b7",
      "parent_span_id": null,
      "name": "User#email is correctly formatted",
      "kind": "SPAN_KIND_INTERNAL",
      "service_name": "example-app",
      "scope_name": "buildkite-test-collector",
      "category": "test",
      "badge": "TEST",
      "label": "User#email is correctly formatted",
      "detail": null,
      "started_at": "2026-11-30T03:14:07.120Z",
      "duration_ns": 412000000,
      "self_time_ns": 92000000,
      "error": false,
      "status_message": null
    }
  ],
  "spans": [
    {
      "span_id": "00f067aa0ba902b7",
      "parent_span_id": null,
      "name": "User#email is correctly formatted",
      "kind": "SPAN_KIND_INTERNAL",
      "service_name": "example-app",
      "scope_name": "buildkite-test-collector",
      "category": "test",
      "badge": "TEST",
      "label": "User#email is correctly formatted",
      "detail": null,
      "started_at": "2026-11-30T03:14:07.120Z",
      "duration_ns": 412000000,
      "self_time_ns": 92000000,
      "error": false,
      "status_message": null
    },
    {
      "span_id": "b7ad6b7169203331",
      "parent_span_id": "00f067aa0ba902b7",
      "name": "SELECT users",
      "kind": "SPAN_KIND_CLIENT",
      "service_name": "example-app",
      "scope_name": "OpenTelemetry::Instrumentation::PG",
      "category": "sql",
      "badge": "SQL",
      "label": "SELECT users",
      "detail": null,
      "started_at": "2026-11-30T03:14:07.150Z",
      "duration_ns": 180000000,
      "self_time_ns": 180000000,
      "error": false,
      "status_message": null
    },
    {
      "span_id": "c3d9f1e2a4b56789",
      "parent_span_id": "00f067aa0ba902b7",
      "name": "GET",
      "kind": "SPAN_KIND_CLIENT",
      "service_name": "example-app",
      "scope_name": "OpenTelemetry::Instrumentation::Net::HTTP",
      "category": "http",
      "badge": "HTTP",
      "label": "GET api.example.com",
      "detail": "https://api.example.com/v1/verify",
      "started_at": "2026-11-30T03:14:07.340Z",
      "duration_ns": 140000000,
      "self_time_ns": 140000000,
      "error": false,
      "status_message": null
    }
  ]
}
```

Traces are kept for 14 days, while executions are kept much longer. Executions recorded before your Buildkite organization started exporting traces never have one. An execution without a trace returns `200 OK` with an empty trace rather than `404 Not Found`. Use `trace_status` to find out why a trace is empty.

Response fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>location</code></th>
    <td>The location of the test in the source code, or <code>null</code> if the location is unknown.</td>
  </tr>
  <tr>
    <th><code>duration</code></th>
    <td>The duration of the execution, in seconds, or <code>null</code> if the duration is unknown.</td>
  </tr>
  <tr>
    <th><code>view</code></th>
    <td>The view returned: <code>summary</code> or <code>full</code>.</td>
  </tr>
  <tr>
    <th><code>trace_id</code></th>
    <td>The OpenTelemetry trace ID, or <code>null</code> if no trace was recorded for the execution.</td>
  </tr>
  <tr>
    <th><code>trace_status</code></th>
    <td>
      <span>Whether the trace was found. This value is the same in both views.</span>
      <ul>
        <li><code>ok</code>: Spans were found, even if the response is truncated.</li>
        <li><code>none</code>: No trace ID was recorded for the execution.</li>
        <li><code>expired</code>: The execution is at least 14 days old.</li>
        <li><code>missing</code>: A trace ID was recorded, but no spans were found within 14 days.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <th><code>span_count</code></th>
    <td>The number of spans in the whole trace, not only the spans returned.</td>
  </tr>
  <tr>
    <th><code>truncated</code></th>
    <td><code>true</code> when the response doesn't cover the whole trace. This happens when the trace has 50,000 or more spans, in which case the rollup stops counting and the <code>categories</code> totals are lower bounds. In the <code>full</code> view, this also happens when the trace has more spans than the <code>spans</code> array can return.</td>
  </tr>
  <tr>
    <th><code>trace_duration_ns</code></th>
    <td>The time from the earliest span start to the latest span end, in nanoseconds. This is not the root span's own duration.</td>
  </tr>
  <tr>
    <th><code>categories</code></th>
    <td>A rollup of every span in the trace by category, ordered by self time. Each item contains <code>category</code>, <code>span_count</code>, <code>duration_ns</code>, and <code>self_time_ns</code>. The <code>duration_ns</code> value is the sum of the span durations, so nested spans in the same category are counted more than once.</td>
  </tr>
  <tr>
    <th><code>slowest_spans</code></th>
    <td>Up to 10 of the slowest spans by self time, ranked across the whole trace even when the <code>spans</code> array is truncated.</td>
  </tr>
  <tr>
    <th><code>spans</code></th>
    <td>Up to the first 2,000 spans in the trace, in start time order. This is <code>null</code> in the <code>summary</code> view, which distinguishes spans that weren't requested from a trace with no spans.</td>
  </tr>
</tbody>
</table>

Each span in `slowest_spans` and `spans` contains the following fields. The `name`, `kind`, `service_name`, `scope_name`, `badge`, `label`, `detail`, and `status_message` values come from your instrumentation and are truncated to 2,000 characters.

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>span_id</code></th>
    <td>The OpenTelemetry span ID.</td>
  </tr>
  <tr>
    <th><code>parent_span_id</code></th>
    <td>The ID of the parent span, or <code>null</code> for a span that anchors the tree.</td>
  </tr>
  <tr>
    <th><code>name</code></th>
    <td>The span name.</td>
  </tr>
  <tr>
    <th><code>kind</code></th>
    <td>The OpenTelemetry span kind, such as <code>SPAN_KIND_CLIENT</code>, or <code>null</code>.</td>
  </tr>
  <tr>
    <th><code>service_name</code></th>
    <td>The service that recorded the span, or <code>null</code>.</td>
  </tr>
  <tr>
    <th><code>scope_name</code></th>
    <td>The OpenTelemetry instrumentation scope, or <code>null</code>.</td>
  </tr>
  <tr>
    <th><code>category</code></th>
    <td>The span category: <code>sql</code>, <code>db</code>, <code>cache</code>, <code>http</code>, <code>rpc</code>, <code>messaging</code>, <code>test</code>, or <code>other</code>. The category is derived from OpenTelemetry semantic convention attributes, or from the instrumentation library when those attributes are absent.</td>
  </tr>
  <tr>
    <th><code>badge</code></th>
    <td>A short uppercase tag for the span, such as <code>SQL</code> or <code>HTTP</code>.</td>
  </tr>
  <tr>
    <th><code>label</code></th>
    <td>What the span did, without repeating the badge. For example, <code>SELECT users</code>. For a database span that records its query text, this is the query.</td>
  </tr>
  <tr>
    <th><code>detail</code></th>
    <td>Supporting text, such as the query or full URL, or <code>null</code>.</td>
  </tr>
  <tr>
    <th><code>started_at</code></th>
    <td>When the span started.</td>
  </tr>
  <tr>
    <th><code>duration_ns</code></th>
    <td>The span duration, in nanoseconds.</td>
  </tr>
  <tr>
    <th><code>self_time_ns</code></th>
    <td>The span duration less the time when at least one of its recorded child spans was running, in nanoseconds.</td>
  </tr>
  <tr>
    <th><code>error</code></th>
    <td><code>true</code> when the span recorded an error.</td>
  </tr>
  <tr>
    <th><code>status_message</code></th>
    <td>The span status message, or <code>null</code>.</td>
  </tr>
</tbody>
</table>

Optional [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>view</code></th>
    <td>
      <span>The amount of detail to return. <code>summary</code> returns the category rollup and slowest spans only, so you can check many executions cheaply. <code>full</code> also returns the <code>spans</code> array.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> <code>summary</code></p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?view=full</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `read_suites`

Success response: `200 OK`

Error responses:

Status | Description
------ | -----------
`401 Unauthorized` | Authentication failed.
`403 Forbidden` | The token lacks the required scope or permission.
`404 Not Found` | The suite doesn't exist, or the execution doesn't exist in the suite. An execution ID that isn't a UUIDv7 also returns this status.
`422 Unprocessable Entity` | The `view` value isn't `summary` or `full`.
{: class="responsive-table"}
