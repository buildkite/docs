# Suites API

## List all suites

Returns a [paginated list](<%= paginated_resource_docs_url %>) of an organization's suites.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites"
```

```json
[
  {
    "id": "3e979a94-a479-4a6e-ab8d-8b6607ffb62c",
    "graphql_id": "U3VpdGUtLS0zZTk3OWE5NC1hNDc5LTRhNmUtYWI4ZC04YjY2MDdmZmI2MmM=",
    "organization_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "slug":"my_suite_slug",
    "name":"My suite name",
    "url":"https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/my_suite_slug",
    "web_url":"https://buildkite.com/organizations/my_great_org/analytics/suites/my_suite_slug",
    "default_branch":"main",
    "application_name": "Buildkite",
    "color": "#FFF700",
    "emoji": "🍋",
    "oidc_policy": null,
    "test_state_management": false,
    "allowed_test_states": []
  }
]
```

Optional [query string parameters](/docs/api#query-string-parameters):

<%= render_markdown partial: 'apis/rest_api/test_engine/suites_query_strings' %>

Required scope: `read_suites`

Success response: `200 OK`

## List suites for a pipeline

Returns a [paginated list](<%= paginated_resource_docs_url %>) of the Buildkite Test Engine suites that have recorded at least one run attributed to a pipeline, ordered by creation time. Each suite is returned once, even if it has recorded several runs for the pipeline.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/pipelines/{pipeline.slug}/suites"
```

```json
[
  {
    "id": "3e979a94-a479-4a6e-ab8d-8b6607ffb62c",
    "graphql_id": "U3VpdGUtLS0zZTk3OWE5NC1hNDc5LTRhNmUtYWI4ZC04YjY2MDdmZmI2MmM=",
    "organization_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "slug":"my_suite_slug",
    "name":"My suite name",
    "url":"https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/my_suite_slug",
    "web_url":"https://buildkite.com/organizations/my_great_org/analytics/suites/my_suite_slug",
    "default_branch":"main",
    "application_name": "Buildkite",
    "color": "#FFF700",
    "emoji": "🍋",
    "oidc_policy": null,
    "test_state_management": false,
    "allowed_test_states": []
  }
]
```

Required scope: `read_suites`

Success response: `200 OK`

## Get a suite

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}"
```

```json
{
  "id": "3e979a94-a479-4a6e-ab8d-8b6607ffb62c",
  "graphql_id": "U3VpdGUtLS0zZTk3OWE5NC1hNDc5LTRhNmUtYWI4ZC04YjY2MDdmZmI2MmM=",
  "organization_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "slug":"my_suite_slug",
  "name":"My suite name",
  "url":"https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/my_suite_slug",
  "web_url":"https://buildkite.com/organizations/my_great_org/analytics/suites/my_suite_slug",
  "default_branch":"main",
  "application_name": "Buildkite",
  "color": "#FFF700",
  "emoji": "🍋",
  "oidc_policy": null,
  "test_state_management": false,
  "allowed_test_states": []
}
```

Optional [query string parameters](/docs/api#query-string-parameters):

<%= render_markdown partial: 'apis/rest_api/test_engine/suites_query_strings' %>

Required scope: `read_suites`

This endpoint also accepts a Buildkite job [OIDC token](/docs/pipelines/configure/tests/test-collection/oidc), if the suite's OIDC policy permits `read_suites`.

Success response: `200 OK`

## Create a suite

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jasmine",
    "default_branch": "main",
    "application_name": "Buildkite",
    "color": "#FFF700",
    "emoji": "🍋",
    "show_api_token": true,
    "team_ids": ["3f4aa5ee-671b-41b0-9b44-b94831db6cc8"]
  }'
```

```json
{
  "id": "3e979a94-a479-4a6e-ab8d-8b6607ffb62c",
  "graphql_id": "U3VpdGUtLS0zZTk3OWE5NC1hNDc5LTRhNmUtYWI4ZC04YjY2MDdmZmI2MmM=",
  "organization_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "slug": "jasmine",
  "name": "Jasmine",
  "url": "https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/jasmine",
  "web_url": "https://buildkite.com/organizations/my_great_org/analytics/suites/jasmine",
  "default_branch": "main",
  "application_name": "Buildkite",
  "color": "#FFF700",
  "emoji": "🍋",
  "api_token": "AAAAAAAAAAAAAAAAAAAAAAAA",
  "oidc_policy": null,
  "test_state_management": false,
  "allowed_test_states": []
}
```

Required [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>Name of the new suite.<br><em>Example:</em> <code>"Jasmine"</code>.</td>
  </tr>
  <tr>
    <th><code>default_branch</code></th>
    <td>Your test suite will default to showing trends for this default branch, but collect data for all test runs.<br><em>Example:</em> <code>"main"</code> or <code>"master"</code>.</td>
  </tr>
</tbody>
</table>

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>show_api_token</code></th>
    <td>Return the suite's API token in the response.<br><em>Default value:</em> <code>false</code>.</td>
  </tr>
  <tr>
    <th><code>team_ids</code></th>
    <td><p>A team UUID or an array of team UUIDs to add this suite to. You can find your team's UUID either using the <a href="/docs/apis/graphql-api">GraphQL API</a>, or on the Settings page for a team. This property is only available if your organization has enabled Teams, in which case it is a required field.</p>
        <em>Example:</em> <code>"team_ids": ["3f4aa5ee-671b-41b0-9b44-b94831db6cc8"]</code></td>
  </tr>
  <tr>
    <th><code>application_name</code></th>
    <td>Application name for the suite.<br><em>Example:</em> <code>"Buildkite"</code></td>
  </tr>
  <tr>
    <th><code>repo_url</code></th>
    <td>HTTPS URL of the repository for the suite.<br><em>Example:</em> <code>"https://example.com/acme/app"</code>.</td>
  </tr>
  <tr>
    <th><code>color</code></th>
    <td>Color for the suite navatar.<br><em>Example:</em> <code>"#FFF700"</code></td>
  </tr>
  <tr>
    <th><code>emoji</code></th>
    <td>Emoji for the suite navatar. Check out our <a href="https://github.com/buildkite/emojis?tab=readme-ov-file#emoji-reference">documentation for supported emoji</a>.<br><em>Example:</em> <code>"🍋"</code>, <code>"\:lemon\:"</code></td>
  </tr>
  <tr>
    <th><code>oidc_policy</code></th>
    <td>The <a href="/docs/pipelines/configure/tests/test-collection/oidc">OIDC policy</a> for the suite, as a YAML string or a JSON array of policy statements. Pass <code>null</code> to clear the policy.<br><em>Example:</em> <code>"- iss: \"https://agent.buildkite.com\"\n  claims:\n    organization_slug: my-org\n    pipeline_slug: my-pipeline\n  scopes:\n    - read_suites\n    - write_uploads\n"</code></td>
  </tr>
  <tr>
    <th><code>flaky_detection</code></th>
    <td>Set to <code>false</code> if you don't want to create the <code>flaky</code> label and the default flaky test detection workflow. The default workflow is created only when your plan includes workflows. This option applies only when creating a suite.<br><em>Default value:</em> <code>true</code>.</td>
  </tr>
  <tr>
    <th><code>test_state_management</code></th>
    <td>Enable <a href="/docs/pipelines/configure/tests/test-suites/test-state-and-quarantine">test state management</a> for the suite. Requires a Pro or Enterprise plan.<br><em>Default value:</em> <code>false</code>.</td>
  </tr>
  <tr>
    <th><code>allowed_test_states</code></th>
    <td>An array of allowed quarantine states: <code>"muted"</code>, <code>"skipped"</code>, or both. Requires <code>test_state_management</code> to be enabled to use these states. Do not include <code>"enabled"</code>, which is always available.<br><em>Default value:</em> <code>[]</code>.<br><em>Example:</em> <code>["muted", "skipped"]</code>.</td>
  </tr>
</tbody>
</table>

Required scope: `write_suites`

Success response: `201 Created`

## Update a suite

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PATCH "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jasmine",
    "default_branch": "main"
  }'
```

```json
{
  "id": "3e979a94-a479-4a6e-ab8d-8b6607ffb62c",
  "graphql_id": "U3VpdGUtLS0zZTk3OWE5NC1hNDc5LTRhNmUtYWI4ZC04YjY2MDdmZmI2MmM=",
  "organization_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "slug": "jasmine",
  "name": "Jasmine",
  "url": "https://api.buildkite.com/v2/analytics/organizations/my_great_org/suites/jasmine",
  "web_url": "https://buildkite.com/organizations/my_great_org/analytics/suites/jasmine",
  "default_branch": "main",
  "application_name": "Buildkite",
  "color": "#FFF700",
  "emoji": "🍋",
  "oidc_policy": null,
  "test_state_management": false,
  "allowed_test_states": []
}
```

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>Name of the suite. Changing the name regenerates the suite's <code>slug</code>. Use the returned <code>slug</code> or <code>url</code> for subsequent requests.<br><em>Example:</em> <code>"Jasmine"</code>.</td>
  </tr>
  <tr>
    <th><code>default_branch</code></th>
    <td>Your test suite will default to showing trends for this default branch, but collect data for all test runs.<br><em>Example:</em> <code>"main"</code> or <code>"master"</code>.</td>
  </tr>
  <tr>
    <th><code>application_name</code></th>
    <td>Application name for the suite.<br><em>Example:</em> <code>"Buildkite"</code></td>
  </tr>
  <tr>
    <th><code>repo_url</code></th>
    <td>HTTPS URL of the repository for the suite.<br><em>Example:</em> <code>"https://example.com/acme/app"</code>.</td>
  </tr>
  <tr>
    <th><code>color</code></th>
    <td>Color for the suite navatar.<br><em>Example:</em> <code>"#ffb7c5"</code></td>
  </tr>
  <tr>
    <th><code>emoji</code></th>
    <td>Emoji for the suite navatar. Check out our <a href="https://github.com/buildkite/emojis?tab=readme-ov-file#emoji-reference">documentation for supported emoji.</a><br><em>Example:</em> <code>"🌸"</code>, <code>"\:cherry_blossom\:"</code></td>
  </tr>
  <tr>
    <th><code>show_api_token</code></th>
    <td>Return the suite's API token in the response.<br><em>Default value:</em> <code>false</code>.</td>
  </tr>
  <tr>
    <th><code>oidc_policy</code></th>
    <td>The <a href="/docs/pipelines/configure/tests/test-collection/oidc">OIDC policy</a> for the suite, as a YAML string or a JSON array of policy statements. Pass <code>null</code> to clear the policy.<br><em>Example:</em> <code>"- iss: \"https://agent.buildkite.com\"\n  claims:\n    organization_slug: my-org\n    pipeline_slug: my-pipeline\n  scopes:\n    - read_suites\n    - write_uploads\n"</code></td>
  </tr>
  <tr>
    <th><code>test_state_management</code></th>
    <td>Enable or disable test state management for the suite. Requires a Pro or Enterprise plan. Disabling permanently resets all muted and skipped tests to enabled. Re-enabling does not restore their previous states.</td>
  </tr>
  <tr>
    <th><code>allowed_test_states</code></th>
    <td>Replace the allowed quarantine states with an array containing <code>"muted"</code>, <code>"skipped"</code>, or both. Do not include <code>"enabled"</code>, which is always available. A state cannot be removed while tests use it or it is the automatic-quarantine default. Pass <code>[]</code> to allow only enabled tests.<br><em>Example:</em> <code>["muted", "skipped"]</code>.</td>
  </tr>
</tbody>
</table>

Required scope: `write_suites`

Success response: `200 OK`

## Delete a suite

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/analytics/organizations/{org.slug}/suites/{suite.slug}"
```

Required scope: `write_suites`

Success response: `204 No Content`
