# Execution traces API

The execution traces API returns the [OpenTelemetry](/docs/pipelines/configure/tests/test-collection/opentelemetry) trace recorded for a test execution, showing where its time went. To compare spans across many executions, use the [span aggregates API](/docs/apis/rest-api/test-engine/span-aggregates).

Spans are ranked by _self time_, which is a span's duration less the time when any of its child spans were running. This means outer spans aren't credited with work they only waited on.

> 📘 OpenTelemetry required
> Traces are only available for executions sent to Buildkite Test Engine using OpenTelemetry. Child spans are subject to your plan's trace ingestion limits.

## Get the trace for an execution

Returns the trace for an execution. The `{suite.slug}` is the suite's slug, and `{execution.id}` is the execution's UUID.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/executions/{execution.id}/trace"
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
  "view": "summary",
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
  "spans": null
}
```

Traces are available for 14 days after the execution. An execution without a trace returns an empty trace, and `trace_status` explains why.

Response fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>trace_status</code></th>
    <td>
      <span>Whether the trace was found:</span>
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
    <td>The number of spans in the trace, including spans not returned.</td>
  </tr>
  <tr>
    <th><code>truncated</code></th>
    <td><code>true</code> when the trace has 50,000 or more spans, or when the view is <code>full</code> and the trace has more than 2,000 spans. At 50,000 spans, <code>span_count</code>, <code>categories</code>, and <code>slowest_spans</code> only cover the first 50,000 spans.</td>
  </tr>
  <tr>
    <th><code>trace_duration_ns</code></th>
    <td>The time from the earliest span start to the latest span end, in nanoseconds.</td>
  </tr>
  <tr>
    <th><code>categories</code></th>
    <td>Span counts, total durations, and self times for each category, ordered by self time.</td>
  </tr>
  <tr>
    <th><code>slowest_spans</code></th>
    <td>Up to 10 spans with the most self time, including spans not in the <code>spans</code> array.</td>
  </tr>
  <tr>
    <th><code>spans</code></th>
    <td>Up to the first 2,000 spans in the trace, in start time order. This is <code>null</code> in the <code>summary</code> view.</td>
  </tr>
</tbody>
</table>

Text values from your instrumentation, such as `name`, `label`, and `detail`, are truncated to 2,000 characters.

Span fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>parent_span_id</code></th>
    <td>The ID of the parent span, or <code>null</code> for a root span.</td>
  </tr>
  <tr>
    <th><code>category</code></th>
    <td>One of <code>sql</code>, <code>db</code>, <code>cache</code>, <code>http</code>, <code>rpc</code>, <code>messaging</code>, <code>test</code>, or <code>other</code>, based on the span's OpenTelemetry attributes or instrumentation library.</td>
  </tr>
  <tr>
    <th><code>badge</code></th>
    <td>A short tag for the span, such as <code>SQL</code> or <code>HTTP</code>.</td>
  </tr>
  <tr>
    <th><code>label</code></th>
    <td>What the span did, such as <code>SELECT users</code>.</td>
  </tr>
  <tr>
    <th><code>detail</code></th>
    <td>Supporting text, such as the query or full URL.</td>
  </tr>
  <tr>
    <th><code>self_time_ns</code></th>
    <td>The span's self time, in nanoseconds.</td>
  </tr>
</tbody>
</table>

Optional [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>view</code></th>
    <td>
      <span>Set to <code>full</code> to also return the <code>spans</code> array.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> <code>summary</code></p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?view=full</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `read_suites`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>404 Not Found</code></th>
    <td>The suite or execution doesn't exist.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td>The <code>view</code> value is invalid.</td>
  </tr>
</tbody>
</table>
