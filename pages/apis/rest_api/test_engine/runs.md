# Runs API

## List all runs

Returns a [paginated list](<%= paginated_resource_docs_url %>) of runs in a test suite.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/runs"
```

```json
[
  {
    "id": "64374307-12ab-4b13-a3f3-6a408f644ea2",
    "branch": "main",
    "commit_sha": "1c3214fcceb2c14579a2c3c50cd78f1442fd8936",
    "state": "finished",
    "result": "failed",
    "executions_count": 112,
    "executions_count_by_result": {
      "passed": 110,
      "failed": 2
    },
    "url": "https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/my_suite_slug/runs/64374307-12ab-4b13-a3f3-6a408f644ea2",
    "web_url": "https://buildkite.com/organizations/my_great_org/analytics/suites/my_suite_slug/runs/64374307-12ab-4b13-a3f3-6a408f644ea2",
    "build_id": "89c02425-7712-4ee5-a694-c94b56b4d54c",
    "created_at": "2023-06-25T05:32:53.228Z"
  }
]
```

Response fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>executions_count</code></th>
    <td>The number of executions in the run. This is <code>0</code> when the run has no executions.</td>
  </tr>
  <tr>
    <th><code>executions_count_by_result</code></th>
    <td>The number of executions in the run, broken down by result. The <code>passed</code> and <code>failed</code> counts are always present. The <code>skipped</code>, <code>pending</code>, and <code>unknown</code> counts are only present when they're non-zero.</td>
  </tr>
</tbody>
</table>

Optional [query string parameters](/docs/api#query-string-parameters):

<%= render_markdown partial: 'apis/rest_api/test_engine/runs_list_query_strings' %>

Required scope: `read_suites`

Success response: `200 OK`

## Get a run

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/runs/{run.id}"
```

```json
{
  "id": "64374307-12ab-4b13-a3f3-6a408f644ea2",
  "branch": "main",
  "commit_sha": "1c3214fcceb2c14579a2c3c50cd78f1442fd8936",
  "state": "finished",
  "result": "failed",
  "executions_count": 112,
  "executions_count_by_result": {
    "passed": 110,
    "failed": 2
  },
  "url": "https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/my_suite_slug/runs/64374307-12ab-4b13-a3f3-6a408f644ea2",
  "web_url": "https://buildkite.com/organizations/my_great_org/analytics/suites/my_suite_slug/runs/64374307-12ab-4b13-a3f3-6a408f644ea2",
  "build_id": "89c02425-7712-4ee5-a694-c94b56b4d54c",
  "created_at": "2023-06-25T05:32:53.228Z"
}
```

`executions_count` and `executions_count_by_result` behave the same as in the [list all runs](#list-all-runs) response above.

Required scope: `read_suites`

Success response: `200 OK`

Runs are created with a `state` of `running` and proceed to `finished` when all uploads have been processed. The run may return to `running` if additional results are uploaded.

A run's `result` starts as `pending` and will proceed to `passed` or `failed` when at least one test result has been processed. The presence of a `passed` or `failed` result does not indicate that the run has finished processing. `result` may change from `passed` to `failed` if additional results are uploaded. The `result` is `failed` when there is at least one failing test in the run, and it is not possible for `result` to change from `failed` to any other state. If a run receives no results within a reasonable time period its `result` will proceed to `stale`.

## Get failed execution data

Returns a [paginated list](<%= paginated_resource_docs_url %>) of failed executions for a run.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}/runs/{run.id}/failed_executions"
```

```json
[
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
    "run_url": "https:://buildkite.com/organizations/buildkite/analytics/suites/my-test-suite/runs/075bbcd9-662c-86f5-9d40-adfa6549eff1",
    "test_url": "https:://buildkite.com/organizations/buildkite/analytics/suites/my-test-suite/tests/f6cb6c43-df94-8b60-81ed-14f9db7bbfd8",
    "test_execution_url": "https:://buildkite.com/organizations/buildkite/analytics/suites/my-test-suite/tests/f6cb6c43-df94-8b60-81ed-14f9db7bbfd8?execution_id=60f0e64c-ae4b-870e-b41f-5431205caf06",
    "tags": {
      "language.name": "ruby",
      "language.version": "3.3.6",
      "custom.env": "staging"
    }
  }
]
```

The `tags` field contains user-defined metadata associated with the execution, returned as a flat map with dot-notation keys. Tags that duplicate other fields already present in the response (`result`, `scm.branch`, `scm.commit_sha`) are excluded. If no user-defined tags exist, this field returns an empty object (`{}`).

Optional [query string parameters](/docs/api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>include_failure_expanded</code></th>
    <td>Set to <code>true</code> to add a <code>failure_expanded</code> field to each execution.<p class="Docs__api-param-eg"><em>Default:</em> <code>false</code></p><p class="Docs__api-param-eg"><em>Example:</em> <code>?include_failure_expanded=true</code></p></td>
  </tr>
</tbody>
</table>

`failure_expanded` is an array of [failure expanded objects](/docs/pipelines/configure/tests/test-collection/importing-json#json-test-results-data-reference-failure-expanded-objects), or `null` if the execution has none:

```json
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
```

Required scope: `read_suites`

Success response: `200 OK`
