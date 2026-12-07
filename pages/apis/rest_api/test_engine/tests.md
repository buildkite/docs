# Tests API

## List tests

Lists the tests in a suite, along with aggregated duration, reliability, and execution metrics for each test over a time range.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -H "Buildkite-Version: 2026-08-01" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/tests"
```

```json
[
  {
    "id": "01867216-8478-7fde-a55a-0300f88bb49b",
    "url": "https://api.buildkite.com/v2/analytics/organizations/acme-inc/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b",
    "web_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b",
    "scope": "User#email",
    "name": "is correctly formatted",
    "location": "./spec/models/user_spec.rb:42",
    "file_name": "./spec/models/user_spec.rb",
    "state": "enabled",
    "state_changed_at": null,
    "labels": ["flaky"],
    "reliability": 0.98,
    "duration_avg": 0.213,
    "duration_sum": 23.856,
    "duration_min": 0.108,
    "duration_max": 1.942,
    "executions_count": 112,
    "executions_count_by_result": {
      "passed": 110,
      "failed": 2
    }
  }
]
```

The `Buildkite-Version` request header opts in to the versioned response shown above, which includes the aggregated metrics. Requests made without this header receive a response which contains only the test attributes `id` through `labels`.

The aggregated metrics in each test are calculated over the time range set by the `period`, `min_timestamp`, and `max_timestamp` query string parameters. Tests without any executions recorded in Test Engine during the requested time range will not be present in the response.

To retrieve flaky tests, filter by the `flaky` label. You can also sort by reliability in ascending order to return the least reliable tests first:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -H "Buildkite-Version: 2026-08-01" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/tests?labels=flaky&sort_by=reliability&order=asc"
```

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>state</code></th>
    <td>The <a href="/docs/pipelines/configure/tests/test-suites/test-state-and-quarantine">lifecycle state</a> of the test: <code>enabled</code>, <code>muted</code>, or <code>skipped</code>. This is always <code>enabled</code> when test state management is disabled for the suite.</td>
  </tr>
  <tr>
    <th><code>state_changed_at</code></th>
    <td>When the test entered its current <code>state</code> (ISO 8601), or <code>null</code> for <code>enabled</code> tests and suites with test state management disabled.</td>
  </tr>
  <tr>
    <th><code>reliability</code></th>
    <td>The reliability of the test, calculated from its passed and failed executions and expressed as a decimal fraction. This is <code>null</code> when the test has no passed or failed executions in the time range.</td>
  </tr>
  <tr>
    <th><code>duration_avg</code></th>
    <td>The average execution duration, in seconds.</td>
  </tr>
  <tr>
    <th><code>duration_sum</code></th>
    <td>The total execution duration, in seconds.</td>
  </tr>
  <tr>
    <th><code>duration_min</code></th>
    <td>The shortest execution duration, in seconds.</td>
  </tr>
  <tr>
    <th><code>duration_max</code></th>
    <td>The longest execution duration, in seconds.</td>
  </tr>
  <tr>
    <th><code>executions_count</code></th>
    <td>The number of executions in the time range.</td>
  </tr>
  <tr>
    <th><code>executions_count_by_result</code></th>
    <td>The number of executions in the time range, broken down by result. The <code>passed</code> and <code>failed</code> counts are always present. The <code>skipped</code>, <code>pending</code>, and <code>unknown</code> counts are only present when they're non-zero.</td>
  </tr>
</tbody>
</table>

### Query string parameters

Some [query string parameters](/docs/api#query-string-parameters) support one or more of the additional operators listed below.

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>!</code></th>
    <td>
      Not equal
      <p class="Docs__api-param-eg"><em>Example:</em> Tests labeled with <code>foo</code> but not <code>bar</code> - <code>labels=foo,!bar</code></p>
    </td>
  </tr>
  <tr>
    <th><code>~</code></th>
    <td>
      Group contains
      <p class="Docs__api-param-eg"><em>Example:</em> tests with one or more failed executions within the requested time period <code>tags=result:~failed</code></p>
    </td>
  </tr>
  <tr>
    <th><code>^</code></th>
    <td>
      Group only
      <p class="Docs__api-param-eg"><em>Example:</em> tests with only failed executions within the requested time period <code>tags=result:^failed</code></p>
    </td>
  </tr>
  <tr>
    <th><code>*</code></th>
    <td>
      Starts with
      <p class="Docs__api-param-eg"><em>Example:</em> tests with executions on branches with the staging- prefix within the requested time period <code>branch=staging-*</code></p>
    </td>
  </tr>
</tbody>
</table>

<%= render_markdown partial: 'apis/rest_api/test_engine/tests_list_query_strings' %>

<%= render_markdown partial: 'apis/rest_api/test_engine/tests_metrics_query_strings' %>

Optional request headers:

<%= render_markdown partial: 'apis/rest_api/test_engine/tests_version_header' %>

This endpoint is [paginated](/docs/apis/rest-api#pagination).

Required scope: `read_suites`

Success response: `200 OK`

## Get a test

Returns a test with aggregated duration, reliability, and execution metrics over a time range, along with its flakiness scores (`transition_count_score` and `probabilistic_flakiness_score`). These scores aren't available from [List tests](#list-tests).

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -H "Buildkite-Version: 2026-08-01" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/tests/{test.id}"
```

```json
{
  "id": "01867216-8478-7fde-a55a-0300f88bb49b",
  "url": "https://api.buildkite.com/v2/analytics/organizations/acme-inc/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b",
  "web_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b",
  "scope": "User#email",
  "name": "is correctly formatted",
  "location": "./spec/models/user_spec.rb:42",
  "file_name": "./spec/models/user_spec.rb",
  "state": "enabled",
  "state_changed_at": null,
  "labels": ["flaky"],
  "reliability": 0.98,
  "duration_avg": 0.213,
  "duration_sum": 23.856,
  "duration_min": 0.108,
  "duration_max": 1.942,
  "executions_count": 112,
  "executions_count_by_result": {
    "passed": 110,
    "failed": 2
  },
  "transition_count_score": {
    "score": 0.4,
    "transition_count": 2,
    "result_count": 5,
    "window_size": 5
  },
  "probabilistic_flakiness_score": {
    "score": 0.216
  }
}
```

The `Buildkite-Version` request header opts in to the versioned response shown above, which includes the aggregated metrics described in [List tests](#list-tests). Requests made without this header receive a response which still includes `transition_count_score` and `probabilistic_flakiness_score`, but otherwise contains only the test attributes `id` through `labels`.

The metrics are calculated over the time range set by the `period`, `min_timestamp`, and `max_timestamp` query string parameters. A test without executions during the requested time range is still returned. Its duration and reliability values are `null`, its `executions_count` is `0`, and its `passed` and `failed` execution counts are `0`.

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>transition_count_score</code></th>
    <td>
      The test's highest score across the suite's active <a href="/docs/pipelines/configure/tests/workflows/monitors#transition-count">transition count monitors</a>, made up of the following fields:
      <ul>
        <li><code>score</code>: A decimal fraction between <code>0.0</code> and <code>1.0</code>. A higher score means the test's results are transitioning between passed and failed more frequently.</li>
        <li><code>transition_count</code>: The number of transitions between passed and failed within the monitor's window.</li>
        <li><code>result_count</code>: The number of results within the monitor's window.</li>
        <li><code>window_size</code>: The maximum number of recent results the monitor scores.</li>
      </ul>
      This is <code>null</code> when the suite has no active transition count monitor, or the monitor hasn't scored the test yet. This score always reflects the test's most recent results, and isn't affected by the <code>period</code>, <code>min_timestamp</code>, or <code>max_timestamp</code> query string parameters.
    </td>
  </tr>
  <tr>
    <th><code>probabilistic_flakiness_score</code></th>
    <td>
      The test's <a href="/docs/pipelines/configure/tests/workflows/monitors#probabilistic-flakiness">probabilistic flakiness score</a>, made up of a single <code>score</code> field: a decimal fraction between <code>0.0</code> and <code>1.0</code>, where a higher score means the test is more likely to be flaky. This is <code>null</code> when the suite has no probabilistic flakiness monitor, or Test Engine hasn't scored the test yet. This score always reflects the test's latest result, and isn't affected by the <code>period</code>, <code>min_timestamp</code>, or <code>max_timestamp</code> query string parameters.
    </td>
  </tr>
</tbody>
</table>

Optional [query string parameters](/docs/api#query-string-parameters):

<%= render_markdown partial: 'apis/rest_api/test_engine/tests_metrics_query_strings' %>

Optional request headers:

<%= render_markdown partial: 'apis/rest_api/test_engine/tests_version_header' %>

Required scope: `read_suites`

Success response: `200 OK`

## Find a test with scope and name

In some situations, you may not have access to UUID to make a call to Test Engine API.
You can locate a test record using its scope and name to retrieve the UUID from the response.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/tests/find" \
  -H "Content-Type: application/json" \
  -d '{
    "scope": "User#email",
    "name": "is correctly formatted"
  }'
```

```json
{
  "id": "01867216-8478-7fde-a55a-0300f88bb49b",
  "url": "https://api.buildkite.com/v2/analytics/organizations/acme-inc/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b",
  "web_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/tests/01867216-8478-7fde-a55a-0300f88bb49b",
  "scope": "User#email",
  "name": "is correctly formatted",
  "location": "./spec/models/user_spec.rb:42",
  "file_name": "./spec/models/user_spec.rb",
  "state": "enabled",
  "state_changed_at": null,
  "labels": ["flaky"]
}
```

Required scope: `read_suites`

Success response: `200 OK`

## Add or remove labels from a test

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PATCH "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/tests/{test.id}/labels" \
  -H "Content-Type: application/json" \
  -d '{
    "operator": "add",
    "labels": ["flaky", "slow"]
  }'
```

```json
{
    "file_name": "./spec/features/cool_spec.rb",
    "id": "ccd837ee-d484-8864-a6ee-29cfae965bd8",
    "labels": [
        "flaky", "slow"
    ],
    "location": "./spec/features/cool_spec.rb:232",
    "name": "one plus one",
    "scope": "A fancy feature",
    "state": "enabled",
    "state_changed_at": null,
    "url": "https://api.buildkite.com/v2/analytics/organizations/acme-inc/suites/acme-suite/tests/ccd837ee-d484-8864-a6ee-29cfae965bd8",
    "web_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/acme-suite/tests/ccd837ee-d484-8864-a6ee-29cfae965bd8"
}
```

Required [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>operator</code></th>
    <td>The operation that will be applied to labels.<br><code>"add"</code> or <code>"remove"</code>.</td>
  </tr>
  <tr>
    <th><code>labels</code></th>
    <td>The labels that will be added or removed. <br><em>Example:</em> <code>["flaky"]</code>.</td>
  </tr>
</tbody>
</table>

Required scope: `write_suites`

Success response: `200 OK`
