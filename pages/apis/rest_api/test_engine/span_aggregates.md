# Span aggregates API

The span aggregates API summarizes the [OpenTelemetry](/docs/pipelines/configure/tests/test-collection/opentelemetry) spans recorded by test executions across a test suite or a Buildkite Pipelines build. Use it to find slow operations that add up across many tests.

Spans are grouped by instrumentation scope, which is the instrumentation library that recorded them, and then by span name. All durations are in nanoseconds, and totals are sums of span durations rather than wall-clock time. Aggregates have hourly precision and are kept for one month, for both suites and builds. To inspect a single execution, use the [execution traces API](/docs/apis/rest-api/test-engine/execution-traces).

> 📘 OpenTelemetry required
> Span aggregates are only available for executions sent to Buildkite Test Engine using OpenTelemetry. Child spans are subject to your plan's trace ingestion limits.

## List span aggregate scopes for a suite

Returns every instrumentation scope in a test suite during the period, with its span count and total duration, longest total duration first. The `{suite.slug}` can be the suite's slug or UUID.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/span-aggregates/scopes?period=7days"
```

```json
[
  {
    "name": "OpenTelemetry::Instrumentation::PG",
    "span_count": 184230,
    "duration_ns": 912345000000
  },
  {
    "name": "OpenTelemetry::Instrumentation::Net::HTTP",
    "span_count": 20511,
    "duration_ns": 401230000000
  },
  {
    "name": "OpenTelemetry::Instrumentation::Redis",
    "span_count": 96002,
    "duration_ns": 58210000000
  }
]
```

Optional [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>period</code></th>
    <td>
      <span>The time period to aggregate over: <code>1hour</code>, <code>4hours</code>, <code>1day</code>, <code>7days</code>, <code>14days</code>, or <code>28days</code>. The period can't exceed your Buildkite organization's API history allowance.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> Your Buildkite organization's default Test Engine time window</p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?period=7days</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `read_suites`

Success response: `200 OK`

## Get span name statistics for a scope in a suite

Returns statistics for the span names in an instrumentation scope of a test suite. Get scope names from the [list span aggregate scopes for a suite](#list-span-aggregate-scopes-for-a-suite) endpoint. The `{suite.slug}` can be the suite's slug or UUID.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/span-aggregates/span-names?period=7days&scope_name=OpenTelemetry::Instrumentation::PG&sort=-p95&limit=10"
```

```json
{
  "scope_name": "OpenTelemetry::Instrumentation::PG",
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

The `p50_duration_ns` and `p95_duration_ns` values are approximate. `span_names_truncated` is `true` when the scope has more span names than `limit`.

Required [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>scope_name</code></th>
    <td>
      <span>The instrumentation scope. An empty value selects the unnamed scope. An unknown scope returns an empty <code>span_names</code> array.</span>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?scope_name=OpenTelemetry::Instrumentation::PG</code></p>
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
      <span>The time period to aggregate over: <code>1hour</code>, <code>4hours</code>, <code>1day</code>, <code>7days</code>, <code>14days</code>, or <code>28days</code>. The period can't exceed your Buildkite organization's API history allowance.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> Your Buildkite organization's default Test Engine time window</p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?period=7days</code></p>
    </td>
  </tr>
  <tr>
    <th><code>sort</code></th>
    <td>
      <span>The statistic to sort by: <code>count</code>, <code>total</code>, <code>avg</code>, <code>p50</code>, <code>p95</code>, or <code>max</code>. Sorts in ascending order, or descending order with a <code>-</code> prefix.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> <code>-total</code></p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?sort=-p95</code></p>
    </td>
  </tr>
  <tr>
    <th><code>limit</code></th>
    <td>
      <span>The number of span names to return, from 1 to 100.</span>
      <p class="Docs__api-param-eg"><em>Default:</em> <code>20</code></p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>?limit=10</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `read_suites`

Success response: `200 OK`

## List span aggregate scopes for a build

Returns every instrumentation scope in a Buildkite Pipelines build, from test suites you can access. The response is the same as [listing span aggregate scopes for a suite](#list-span-aggregate-scopes-for-a-suite), covering the whole build.

The build identifier must be the build UUID, not the pipeline build number.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/builds/{build.id}/span-aggregates/scopes"
```

```json
[
  {
    "name": "OpenTelemetry::Instrumentation::PG",
    "span_count": 6214,
    "duration_ns": 31877000000
  },
  {
    "name": "OpenTelemetry::Instrumentation::Net::HTTP",
    "span_count": 702,
    "duration_ns": 14020000000
  }
]
```

Required scope: `read_suites`

Success response: `200 OK`

## Get span name statistics for a scope in a build

Returns statistics for the span names in an instrumentation scope of a Buildkite Pipelines build, from test suites you can access. Get scope names from the [list span aggregate scopes for a build](#list-span-aggregate-scopes-for-a-build) endpoint. The response and the `scope_name`, `sort`, and `limit` query string parameters are the same as [getting span name statistics for a scope in a suite](#get-span-name-statistics-for-a-scope-in-a-suite). There's no `period` parameter.

The build identifier must be the build UUID, not the pipeline build number.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/builds/{build.id}/span-aggregates/span-names?scope_name=OpenTelemetry::Instrumentation::PG&sort=-total&limit=20"
```

```json
{
  "scope_name": "OpenTelemetry::Instrumentation::PG",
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

Required scope: `read_suites`

Success response: `200 OK`

## Error responses

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>404 Not Found</code></th>
    <td>The suite or build doesn't exist or isn't accessible.</td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td>A query string parameter is invalid, or <code>scope_name</code> is missing.</td>
  </tr>
</tbody>
</table>
