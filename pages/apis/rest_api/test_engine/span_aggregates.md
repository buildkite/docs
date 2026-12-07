# Span aggregates API

The span aggregates API summarizes the [OpenTelemetry](/docs/pipelines/configure/tests/test-collection/opentelemetry) spans recorded by test executions, either across a test suite or across a single Buildkite Pipelines build. Use it to find hot paths that may not show up in a single execution but have a cumulative cost across many.

Spans are grouped first by instrumentation scope, which is the OpenTelemetry instrumentation library that recorded them, and then by span name within a scope. Start by [listing the scopes](#list-span-aggregate-scopes-for-a-suite), then get statistics for the span names in a scope of interest. To inspect the spans of one execution, use the [execution traces API](/docs/apis/rest-api/test-engine/execution-traces).

All durations are in nanoseconds. Totals are sums of span durations, not wall-clock time.

> 📘 OpenTelemetry trace ingestion required
> Span aggregates are only available for Buildkite organizations that send test results to Buildkite Test Engine using [OpenTelemetry](/docs/pipelines/configure/tests/test-collection/opentelemetry). Sending child spans is subject to your plan's trace ingestion limits.

## List span aggregate scopes for a suite

Returns the instrumentation scopes for a test suite, with span counts and total durations across all builds in the period. Results are ordered by total duration descending, and then by name ascending. The `{suite.slug}` can be the suite's slug or UUID.

Aggregates have hourly precision and are kept for one month. This endpoint isn't paginated. It returns every scope, or an empty array.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/span-aggregates/scopes?period=7days"
```

```json
[
  {
    "name": "pg",
    "span_count": 184230,
    "duration_ns": 912345000000
  },
  {
    "name": "net_http",
    "span_count": 20511,
    "duration_ns": 401230000000
  },
  {
    "name": "redis",
    "span_count": 96002,
    "duration_ns": 58210000000
  }
]
```

Response fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>The instrumentation scope name.</td>
  </tr>
  <tr>
    <th><code>span_count</code></th>
    <td>The number of spans recorded by the scope.</td>
  </tr>
  <tr>
    <th><code>duration_ns</code></th>
    <td>The sum of the durations of the spans, in nanoseconds.</td>
  </tr>
</tbody>
</table>

Optional [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>period</code></th>
    <td>
      <span>The time period to aggregate over. Valid values are <code>1hour</code>, <code>4hours</code>, <code>1day</code>, <code>7days</code>, <code>14days</code>, and <code>28days</code>. Other values, and periods beyond your Buildkite organization's API history allowance, return <code>422 Unprocessable Entity</code>. When omitted, your Buildkite organization's default relative period is used.</span>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?period=7days</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `read_suites`

Success response: `200 OK`

## Get span name statistics for a suite scope

Returns statistics for the span names in one instrumentation scope of a test suite, across all builds in the period. The `{suite.slug}` can be the suite's slug or UUID.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/span-aggregates/span-names?period=7days&scope_name=pg&sort=-p95&limit=10"
```

```json
{
  "scope_name": "pg",
  "span_names": [
    {
      "name": "SELECT orders",
      "span_count": 4120,
      "duration_ns": 98460000000,
      "avg_duration_ns": 23898058.25,
      "p50_duration_ns": 12400000,
      "p95_duration_ns": 81200000,
      "max_duration_ns": 1204000000
    },
    {
      "name": "UPDATE users",
      "span_count": 1835,
      "duration_ns": 30110000000,
      "avg_duration_ns": 16408719.35,
      "p50_duration_ns": 9800000,
      "p95_duration_ns": 47500000,
      "max_duration_ns": 312000000
    }
  ],
  "span_names_truncated": true
}
```

Response fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>scope_name</code></th>
    <td>The requested instrumentation scope.</td>
  </tr>
  <tr>
    <th><code>span_names</code></th>
    <td>
      <span>Statistics for each span name in the scope. Each item contains:</span>
      <ul>
        <li><code>name</code>: The span name.</li>
        <li><code>span_count</code>: The number of spans with this name.</li>
        <li><code>duration_ns</code>: The total duration of the spans.</li>
        <li><code>avg_duration_ns</code>: The average span duration.</li>
        <li><code>p50_duration_ns</code>: The approximate median span duration.</li>
        <li><code>p95_duration_ns</code>: The approximate 95th percentile span duration.</li>
        <li><code>max_duration_ns</code>: The longest span duration.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <th><code>span_names_truncated</code></th>
    <td><code>true</code> when the scope has more span names than <code>limit</code>.</td>
  </tr>
</tbody>
</table>

Required [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>scope_name</code></th>
    <td>
      <span>The instrumentation scope to return span names for. This parameter must always be supplied, and requests without it return <code>422 Unprocessable Entity</code>. An empty value selects the unnamed scope. An unknown scope returns an empty <code>span_names</code> array.</span>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?scope_name=pg</code></p>
    </td>
  </tr>
</tbody>
</table>

Optional query string parameters:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>period</code></th>
    <td>
      <span>The time period to aggregate over. Valid values are <code>1hour</code>, <code>4hours</code>, <code>1day</code>, <code>7days</code>, <code>14days</code>, and <code>28days</code>. Other values, and periods beyond your Buildkite organization's API history allowance, return <code>422 Unprocessable Entity</code>. When omitted, your Buildkite organization's default relative period is used.</span>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?period=7days</code></p>
    </td>
  </tr>
  <tr>
    <th><code>sort</code></th>
    <td>
      <span>The statistic to sort by. Valid values are <code>count</code>, <code>total</code>, <code>avg</code>, <code>p50</code>, <code>p95</code>, and <code>max</code>. Results are sorted in ascending order, unless the value is prefixed with <code>-</code>. Ties are sorted by name in ascending order. Other values return <code>422 Unprocessable Entity</code>.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> <code>-total</code></p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?sort=-p95</code></p>
    </td>
  </tr>
  <tr>
    <th><code>limit</code></th>
    <td>
      <span>The maximum number of span names to return, from 1 to 100. Other values return <code>422 Unprocessable Entity</code>.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> <code>20</code></p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?limit=10</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `read_suites`

Success response: `200 OK`

## List span aggregate scopes for a build

Returns the instrumentation scopes for a Buildkite Pipelines build, with span counts and total durations across the whole build. The build covers spans from when it was created until it finished, or until the current time for a running build. The response and its ordering are the same as when you [list span aggregate scopes for a suite](#list-span-aggregate-scopes-for-a-suite).

The build identifier must be the build UUID, not the pipeline build number. You must have access to the build's pipeline, and results only include test suites you can access.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/builds/{build.id}/span-aggregates/scopes"
```

```json
[
  {
    "name": "pg",
    "span_count": 6214,
    "duration_ns": 31877000000
  },
  {
    "name": "net_http",
    "span_count": 702,
    "duration_ns": 14020000000
  }
]
```

This endpoint has no query string parameters.

Required scope: `read_suites`

Success response: `200 OK`

## Get span name statistics for a build scope

Returns statistics for the span names in one instrumentation scope of a Buildkite Pipelines build, across the whole build. The response, ordering, and `scope_name`, `sort`, and `limit` query string parameters are the same as when you [get span name statistics for a suite scope](#get-span-name-statistics-for-a-suite-scope). This endpoint doesn't accept a `period` parameter.

The build identifier must be the build UUID, not the pipeline build number. You must have access to the build's pipeline, and results only include test suites you can access.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/builds/{build.id}/span-aggregates/span-names?scope_name=pg&sort=-total&limit=20"
```

```json
{
  "scope_name": "pg",
  "span_names": [
    {
      "name": "SELECT orders",
      "span_count": 142,
      "duration_ns": 3398000000,
      "avg_duration_ns": 23929577.46,
      "p50_duration_ns": 12100000,
      "p95_duration_ns": 80300000,
      "max_duration_ns": 401000000
    }
  ],
  "span_names_truncated": false
}
```

Required query string parameters: `scope_name`

Optional query string parameters: `sort` and `limit`

Required scope: `read_suites`

Success response: `200 OK`

## Error responses

The span aggregates endpoints return the following error responses.

Status | Description
------ | -----------
`401 Unauthorized` | Authentication failed.
`403 Forbidden` | The token lacks the required scope or permission.
`404 Not Found` | The suite or build doesn't exist or isn't accessible.
`422 Unprocessable Entity` | A query string parameter is missing or invalid. For example, `scope_name` is missing, `sort` or `limit` is invalid, or `period` is invalid or exceeds your Buildkite organization's API history allowance.
{: class="responsive-table"}
