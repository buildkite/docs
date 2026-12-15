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

## Get a test's failed executions

Returns a test's failed executions across runs, newest first. By default, Test Engine searches the past day.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/tests/{test.id}/failed_executions"
```

```json
{
  "items": [
    {
      "execution_id": "60f0e64c-ae4b-870e-b41f-5431205caf06",
      "run_id": "075bbcd9-662c-86f5-9d40-adfa6549eff1",
      "test_id": "f6cb6c43-df94-8b60-81ed-14f9db7bbfd8",
      "run_name": "075bbcd9-662c-86f5-9d40-adfa6549eff1",
      "commit_sha": "1c3214fcceb2c14579a2c3c50cd78f1442fd8936",
      "created_at": "2025-02-03T05:32:53.228Z",
      "branch": "main",
      "failure_reason": "it didn't work",
      "duration": 3.79073,
      "location": "./spec/models/user.rb:23",
      "test_name": "Deploy should be available",
      "run_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/runs/075bbcd9-662c-86f5-9d40-adfa6549eff1",
      "test_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/tests/f6cb6c43-df94-8b60-81ed-14f9db7bbfd8",
      "test_execution_url": "https://buildkite.com/organizations/acme-inc/analytics/suites/example-suite/tests/f6cb6c43-df94-8b60-81ed-14f9db7bbfd8?execution_id=60f0e64c-ae4b-870e-b41f-5431205caf06",
      "tags": {
        "language.name": "ruby",
        "language.version": "3.3.6",
        "custom.env": "staging"
      }
    }
  ],
  "links": {
    "next": "https://api.buildkite.com/v2/analytics/organizations/acme-inc/suites/example-suite/tests/f6cb6c43-df94-8b60-81ed-14f9db7bbfd8/failed_executions?after={cursor}"
  }
}
```

An empty `items` array means no failed executions matched your filters within the requested time window. You can't infer whether the test passed recently or failed outside that window. To search further back, extend the time window within your organization's quota.

The `tags` field contains execution metadata as a flat map with dot-separated keys. Test Engine excludes `result`, `scm.branch`, and `scm.commit_sha` because they duplicate information in the response. If no tags remain, `tags` is an empty object (`{}`).

Set `include_failure_expanded=true` to include `failure_expanded` in each execution. The field contains an array of [failure expanded objects](/docs/pipelines/configure/tests/test-collection/importing-json#json-test-results-data-reference-failure-expanded-objects) or `null` if the execution has no additional failure details. For example:

```json
{
  "failure_expanded": [
    {
      "backtrace": [
        "./spec/models/user_spec.rb:23:in 'block (2 levels)'"
      ],
      "expanded": [
        "expected: true",
        "     got: false"
      ]
    }
  ]
}
```

### Pagination

To get the next page, follow the `links.next` URL in the response body. The `Link` response header also includes this URL as `rel="next"`. Stop when the response omits `links.next`.

This endpoint supports forward pagination only. It doesn't return a total count or accept the `page` or `before` parameters.

### Query string parameters

Use `period` for a relative time window or specify `min_timestamp`, `max_timestamp`, or both. You can't combine `period` with either timestamp.

Your organization's API quota limits both the length of the window and how far back it can start. The maximum is normally 28 days, or one day for organizations that use only Test Engine Personal. Custom quotas allow up to 90 days. Test Engine returns `422 Unprocessable Entity` if the window exceeds either limit, even if you request only an hour of data from before the cutoff.

For example, to search the past hour, set `min_timestamp` to one hour ago in ISO 8601 format and omit `max_timestamp`.

All query string parameters are optional:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>branch</code></th>
    <td>Returns only failed executions on the specified branch.<p class="Docs__api-param-eg"><em>Example:</em> <code>?branch=main</code></p><p><em>Supported operators:</em> <code>! *</code></p></td>
  </tr>
  <tr>
    <th><code>tags</code></th>
    <td>Filters the results by a comma-separated list of execution tags, using <code>key:value</code> syntax. The <code>result</code> tag's <code>~</code> and <code>^</code> group operators aren't supported here, because every execution returned has already failed.<p class="Docs__api-param-eg"><em>Example:</em> <code>?tags=framework:rspec,custom.env:!staging</code></p><p><em>Supported operators:</em> <code>! *</code></p></td>
  </tr>
  <tr>
    <th><code>period</code></th>
    <td>Searches the specified period ending at the current time, for example <code>7days</code> or <code>28days</code>.<p class="Docs__api-param-eg"><em>Example:</em> <code>?period=7days</code></p></td>
  </tr>
  <tr>
    <th><code>min_timestamp</code></th>
    <td>The start of the time window as an ISO 8601 timestamp. Defaults to one day before the current time, even if you specify <code>max_timestamp</code>.</td>
  </tr>
  <tr>
    <th><code>max_timestamp</code></th>
    <td>The end of the time window as an ISO 8601 timestamp. Defaults to the current time.</td>
  </tr>
  <tr>
    <th><code>include_failure_expanded</code></th>
    <td>Set to <code>true</code> to add a <code>failure_expanded</code> field to each execution.<p class="Docs__api-param-eg"><em>Default:</em> <code>false</code></p><p class="Docs__api-param-eg"><em>Example:</em> <code>?include_failure_expanded=true</code></p></td>
  </tr>
  <tr>
    <th><code>after</code></th>
    <td>The cursor from the previous response's <code>links.next</code> URL. Use the cursor as returned to get the next page.</td>
  </tr>
  <tr>
    <th><code>per_page</code></th>
    <td>The number of results to return per page.<p class="Docs__api-param-eg"><em>Default:</em> <code>30</code></p><p class="Docs__api-param-eg"><em>Maximum:</em> <code>100</code></p></td>
  </tr>
</tbody>
</table>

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
