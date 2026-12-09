# Importing JSON

If a test collector is not available for your test framework, you can upload test results directly to the Test Engine API or [write your own test collector](/docs/pipelines/configure/tests/test-collection/your-own-collectors).
You can upload JSON-formatted test results (described in this page) or [JUnit XML](/docs/pipelines/configure/tests/test-collection/importing-junit-xml).

## Supported upload formats

When you upload test results to the Upload API, set the `format` field to match the data you're uploading. The Upload API supports the Buildkite JSON format, as well as the native JSON output from several popular test runners, which you can upload directly without any format conversion.

The following `format` values are supported:

<table>
  <thead>
    <tr>
      <th>Format value</th>
      <th>Description</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>json</code></td>
      <td>Buildkite's <a href="#json-test-results-data-reference">JSON test results format</a>, described on this page.</td>
    </tr>
    <tr>
      <td><code>rspec-json</code></td>
      <td>Native JSON output from RSpec.</td>
    </tr>
    <tr>
      <td><code>jest-json</code></td>
      <td>Native JSON output from Jest.</td>
    </tr>
    <tr>
      <td><code>playwright-json</code></td>
      <td>Native JSON output from Playwright.</td>
    </tr>
    <tr>
      <td><code>cucumber-json</code></td>
      <td>Native JSON output from Cucumber (Ruby).</td>
    </tr>
  </tbody>
</table>

To upload native JSON output from a test runner, set the `format` field to the matching value (for example, `rspec-json`) in your Upload API request, and pass the raw output file as the `data` field. The rest of the request is the same as the examples below.

You can also upload native output through the [Test Engine Client (`bktest`)](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client). To import [JUnit XML](/docs/pipelines/configure/tests/test-collection/importing-junit-xml) instead, set `format` to `junit`.

## How to import JSON in Buildkite

It's possible to import JSON (or [JUnit](/docs/pipelines/configure/tests/test-collection/importing-junit-xml#how-to-import-junit-xml-in-buildkite) files) to Buildkite Test Engine with or without the help of a plugin.

### Using a plugin

To import [JSON-formatted test results](#json-test-results-data-reference) to Test Engine using [Test Collector plugin](https://github.com/buildkite-plugins/test-collector-buildkite-plugin) from a build step:

```yml
steps:
  - label: "🔨 Test"
    command: "make test"
    plugins:
      - test-collector#v1.0.0:
          files: "test-data-*.json"
          format: "json"
```
{: codeblock-file="pipeline.yml"}

See more configuration information in the [Test Collector plugin README](https://github.com/buildkite-plugins/test-collector-buildkite-plugin).

Using the plugin is the recommended way as it allows for a better debugging process in case of an issue.

### Without a plugin

If for some reason you cannot or do not want to use the [Test Collector plugin](https://github.com/buildkite-plugins/test-collector-buildkite-plugin), or if you are looking to implement your own integration, another approach is possible.

To import [JSON-formatted test results](#json-test-results-data-reference) in Buildkite, make a `POST` request to `https://analytics-api.buildkite.com/v1/uploads` with a `multipart/form-data`.

For example, to import the contents of a [JSON-formatted test results](#json-test-results-data-reference) (`test-results.json`):

1. Securely [set the Test Engine token environment variable](/docs/pipelines/security/secrets/managing) (`BUILDKITE_ANALYTICS_TOKEN`).

2. Run the following `curl` command:

    ```sh
    curl \
      -X POST \
      -H "Authorization: Token token=\"$BUILDKITE_ANALYTICS_TOKEN\"" \
      -F "data=@test-results.json" \
      -F "format=json" \
      -F "run_env[CI]=buildkite" \
      -F "run_env[key]=$BUILDKITE_BUILD_ID" \
      -F "run_env[url]=$BUILDKITE_BUILD_URL" \
      -F "run_env[branch]=$BUILDKITE_BRANCH" \
      -F "run_env[commit_sha]=$BUILDKITE_COMMIT" \
      -F "run_env[number]=$BUILDKITE_BUILD_NUMBER" \
      -F "run_env[job_id]=$BUILDKITE_JOB_ID" \
      -F "run_env[message]=$BUILDKITE_MESSAGE" \
      https://analytics-api.buildkite.com/v1/uploads
    ```

To learn more about passing through environment variables to `run_env`-prefixed fields, see the [Buildkite](/docs/pipelines/configure/tests/test-collection/ci-environments#buildkite) or [Other CI providers](/docs/pipelines/configure/tests/test-collection/ci-environments#other-ci-providers) (including manually) on the [CI environments](/docs/pipelines/configure/tests/test-collection/ci-environments) page.

The upload API responds with `202 Accepted` before it processes the test results. The response includes an `upload_url`, which links to a page that shows whether the upload was processed successfully and, if not, the reason. During processing, test results that fail validation are skipped and valid results from the same upload are still ingested. The upload page doesn't list which individual test results were skipped.

To group results from multiple files into one run (for example, one file for each parallel job), upload each file separately with the same `run_env[key]` value.

#### Upload level custom tags

You can configure custom tags on upload level, they will be applied server-side to every execution therein.
This is an efficient way to tag every execution with values that don't vary within one configuration, for example, cloud environment details, language/framework versions.

```sh
curl \
  -X POST \
  ... \
  -F "tags[team]=frontend" \
  -F "tags[feature]=alchemy" \
  https://analytics-api.buildkite.com/v1/uploads
```

Upload-level tags may be overwritten by execution-level tags, check [Execution level custom tags](/docs/pipelines/configure/tests/test-collection/importing-json#json-test-results-data-reference-execution-level-custom-tags).


## How to import JSON in CircleCI

To import [JSON-formatted test results](#json-test-results-data-reference), make a `POST` request to `https://analytics-api.buildkite.com/v1/uploads` with a `multipart/form-data` body, including as many of the following fields as possible in the request body:

For example, to import the contents of a `test-results.json` file in a CircleCI pipeline:

1. Securely [set the Test Engine token environment variable](/docs/pipelines/security/secrets/managing) (`BUILDKITE_ANALYTICS_TOKEN`).

2. Run the following `curl` command:

    ```sh
    curl \
    -X POST \
    -H "Authorization: Token token=\"$BUILDKITE_ANALYTICS_TOKEN\"" \
    -F "data=@test-results.json" \
    -F "format=json" \
    -F "run_env[CI]=circleci" \
    -F "run_env[key]=$CIRCLE_WORKFLOW_ID-$CIRCLE_BUILD_NUM" \
    -F "run_env[number]=$CIRCLE_BUILD_NUM" \
    -F "run_env[branch]=$CIRCLE_BRANCH" \
    -F "run_env[commit_sha]=$CIRCLE_SHA1" \
    -F "run_env[url]=$CIRCLE_BUILD_URL" \
    https://analytics-api.buildkite.com/v1/uploads
    ```

To learn more about passing through environment variables to `run_env`-prefixed fields, see [CI environments > CircleCI](/docs/pipelines/configure/tests/test-collection/ci-environments#circleci) page section.

The upload API responds with `202 Accepted` before it processes the test results. The response includes an `upload_url`, which links to a page that shows whether the upload was processed successfully and, if not, the reason. During processing, test results that fail validation are skipped and valid results from the same upload are still ingested. The upload page doesn't list which individual test results were skipped.

To group results from multiple files into one run (for example, one file for each parallel job), upload each file separately with the same `run_env[key]` value.

## How to import JSON in GitHub Actions

To import [JSON-formatted test results](#json-test-results-data-reference), make a `POST` request to `https://analytics-api.buildkite.com/v1/uploads` with a `multipart/form-data` body, including as many of the following fields as possible in the request body:

For example, to import the contents of a `test-results.json` file in a GitHub Actions pipeline run:

1. Securely [set the Test Engine token environment variable](/docs/pipelines/security/secrets/managing) (`BUILDKITE_ANALYTICS_TOKEN`).

2. Run the following `curl` command:

    ```sh
    curl \
    -X POST \
    -H "Authorization: Token token=\"$BUILDKITE_ANALYTICS_TOKEN\"" \
    -F "data=@test-results.json" \
    -F "format=json" \
    -F "run_env[CI]=github_actions" \
    -F "run_env[key]=$GITHUB_ACTION-$GITHUB_RUN_NUMBER-$GITHUB_RUN_ATTEMPT" \
    -F "run_env[number]=$GITHUB_RUN_NUMBER" \
    -F "run_env[branch]=$GITHUB_REF" \
    -F "run_env[commit_sha]=$GITHUB_SHA" \
    -F "run_env[url]=https://github.com/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID" \
    https://analytics-api.buildkite.com/v1/uploads
    ```

To learn more about passing through environment variables to `run_env`-prefixed fields, see [CI environments > GitHub Actions](/docs/pipelines/configure/tests/test-collection/ci-environments#github-actions) page section.

The upload API responds with `202 Accepted` before it processes the test results. The response includes an `upload_url`, which links to a page that shows whether the upload was processed successfully and, if not, the reason. During processing, test results that fail validation are skipped and valid results from the same upload are still ingested. The upload page doesn't list which individual test results were skipped.

To group results from multiple files into one run (for example, one file for each parallel job), upload each file separately with the same `run_env[key]` value.

## JSON test results data reference

JSON test results data is made up of an array of one or more "test result" objects.
A test result object contains an overall result and metadata.
It also contains a `history` object, which is a summary of the duration of the test run.
Within the history object, detailed `span` objects record the highest resolution details of the test run.

Schematically, the JSON test results data is like this:

<!-- markdownlint-capture -->
<!-- markdownlint-disable MD007 -->

- [Test results](#json-test-results-data-reference-test-result-objects)
   + [History](#json-test-results-data-reference-history-objects)
       - [Spans](#json-test-results-data-reference-span-objects)
         + [Detail](#json-test-results-data-reference-detail-objects)

<!-- markdownlint-restore -->

Or in a simplified code view:

```js
[
  {
    /* Test result object */
    "history": {
      /* history object */
      "children": [
        /* span objects */
      ]
    }
  },
  { /* Test result object */ },
]
```

### Test result objects

A test result represents a single test run.

<%
def render_enumerated_values(values)
  if values.nil? or values.length == 1
    return ''
  end

  if values.length == 1
    return "(<code>#{values[0]}</code>)"
  end

  if values.length == 2
    return "(<code>#{values[0]}</code> or <code>#{values[1]}</code>)"
  end

  return '(' + values[0..-2].map{|value| "<code>#{value}</code>"}.join(', ') + " or <code>#{values[-1]}</code>)"
end
%>

<table class="responsive-table">
  <thead>
    <tr>
      <th>Key</th>
      <th>Type</th>
      <th>Description</th>
      <th>Examples</th>
    </tr>
  </thead>
  <tbody>
    <% TEST_ENGINE_JSON_FIELDS_TEST_RESULT['fields'].each do |field| -%>
      <tr>
        <td><code><%= field['name'] %></code> <%= '(required)' if field['required'] %></td>
        <td><%= field['type'] %> <%= render_enumerated_values(field['enumerated_values']) %></td>
        <td>
          <%= render_markdown(text: field['desc']) %>
        </td>
        <td>
          <%= field['examples'].map{|example| "<code>#{render_markdown(text: example)}</code>"}.join(', ') unless field['examples'].nil? %>
        </td>
      </tr>
    <% end -%>
  </tbody>
</table>

**Example:**

```js
{
  "scope": "Analytics::Upload associations",
  "name": "fails",
  "location": "./spec/models/analytics/upload_spec.rb:24",
  "file_name": "./spec/models/analytics/upload_spec.rb",
  "result": "failed",
  "failure_reason": "Failure/Error: expect(true).to eq false",
  "failure_expanded": [
    /* failure_expanded object */
  ],
  "history": {
    /* history object */
  }
}
```

> 🚧 Location and test ownership
> Use the top-level `location` field for [test ownership](/docs/pipelines/configure/tests/test-suites/test-ownership). A value only in `tags` (for example `tags.location`) is not used for ownership matching. Path-only values are valid; a line number is optional. Each newer upload of the same test overwrites `location`, and an upload that omits it clears any previous value. Include `location` on every upload path that reports the same tests.

### Failure expanded objects

A failure expanded array contains extra details about the failed test.

<table class="responsive-table">
  <thead>
    <tr>
      <th>Key</th>
      <th>Type</th>
      <th>Description</th>
    </tr>
  </thead>
  <tbody>
    <% TEST_ENGINE_JSON_FIELDS_FAILURE_EXPANDED['fields'].each do |field| -%>
      <tr>
        <td><code><%= field['name'] %></code> <%= '(required)' if field['required'] %></td>
        <td><%= field['type'] %> <%= render_enumerated_values(field['enumerated_values']) %></td>
        <td>
          <%= render_markdown(text: field['desc']) %>
        </td>
      </tr>
    <% end -%>
  </tbody>
</table>

**Example:**

```js
{
  "expanded": [
    "  expected: false",
    "       got: true",
    "",
    "  (compared using ==)",
    "",
    "  Diff:",
    "  @@ -1 +1 @@",
    "  -false","  +true"
  ],
  "backtrace": [
    "./spec/models/analytics/upload_spec.rb:25:in `block (3 levels) in <top (required)>'","./spec/support/log.rb:17:in `run'",
    "./spec/support/log.rb:66:in `block (2 levels) in <top (required)>'",
    "./spec/support/database.rb:19:in `block (2 levels) in <top (required)>'",
    "/Users/abc/Documents/rspec-buildkite-analytics/lib/rspec/buildkite/analytics/uploader.rb:153:in `block (2 levels) in configure'",
    "-e:1:in `<main>'"
  ]
}
```

### History objects

A history object represents the overall duration of the test run and contains detailed span data, more finely recording the test run.

<table class="responsive-table">
  <thead>
    <tr>
      <th>Key</th>
      <th>Type</th>
      <th>Description</th>
    </tr>
  </thead>
  <tbody>
    <% TEST_ENGINE_JSON_FIELDS_HISTORY['fields'].each do |field| -%>
      <tr>
        <td><code><%= field['name'] %></code> <%= '(required)' if field['required'] %></td>
        <td><%= field['type'] %> <%= render_enumerated_values(field['enumerated_values']) %></td>
        <td>
          <%= render_markdown(text: field['desc']) %>
        </td>
      </tr>
    <% end -%>
  </tbody>
</table>

**Example:**

```js
{
  "start_at": 347611.724809,
  "end_at": 347612.451041,
  "duration": 0.726232000044547,
  "children": [
    /* span objects */
  ]
}
```

### Execution level custom tags

You can add arbitrary tags to your test executions to enable custom grouping and filtering of test metrics.

**Example:**

```json
{
  "team": "frontend",
  "feature": "a-great-feature"
}
```

### Span objects

Span objects represent the finest duration resolution of a test run.
It represents, for example, the duration of an individual database query within a test.

<table class="responsive-table">
  <thead>
    <tr>
      <th>Key</th>
      <th>Type</th>
      <th>Description</th>
    </tr>
  </thead>
  <tbody>
    <% TEST_ENGINE_JSON_FIELDS_SPAN['fields'].each do |field| -%>
      <tr>
        <td><code><%= field['name'] %></code> <%= '(required)' if field['required'] %></td>
        <td><%= field['type'] %> <%= render_enumerated_values(field['enumerated_values']) %></td>
        <td>
          <%= render_markdown(text: field['desc']) %>
        </td>
      </tr>
    <% end -%>
  </tbody>
</table>

**Example:**

```js
{
  "section": "sql",
  "start_at": 347611.734956,
  "end_at": 347611.735647,
  "duration": 0.0006910000229254365
  "detail": {
    ...
  }
}
```

### Detail objects

Detail objects contain additional information about the span.

<table class="responsive-table">
  <thead>
    <tr>
      <th>Key</th>
      <th>Type</th>
      <th>Description</th>
    </tr>
  </thead>
  <tbody>
    <% TEST_ENGINE_JSON_FIELDS_DETAIL['fields'].each do |field| -%>
      <tr>
        <td><code><%= field['name'] %></code> <%= '(required)' if field['required'] %></td>
        <td><%= field['type'] %> <%= render_enumerated_values(field['enumerated_values']) %></td>
        <td>
          <%= render_markdown(text: field['desc']) %>
        </td>
      </tr>
    <% end -%>
  </tbody>
</table>

**HTTP Example:**

```js
{
  "detail": {
    method: "POST",
    url: "https://example.com",
    lib: "curl"
  }
}
```

**SQL Example:**

```js
{
  "detail": {
    query: "SELECT * FROM ..."
  }
}
```

**Annotation Example:**

```js
{
  "detail": {
    content: "Visting Login"
  }
}
```

### Test result format

The following JSON code block shows an example of how your JSON test results should be formatted, so that these results can be successfully uploaded to Test Engine.

```json
[
  {
    "scope": "Analytics::Upload associations",
    "name": "fails",
    "location": "./spec/models/analytics/upload_spec.rb:24",
    "file_name": "./spec/models/analytics/upload_spec.rb",
    "result": "failed",
    "failure_reason": "Failure/Error: expect(true).to eq false",
    "failure_expanded": [],
    "history": {
      "start_at": 347611.724809,
      "end_at": 347612.451041,
      "duration": 0.726232000044547,
      "children": [
        {
          "section": "http",
          "start_at": 347611.734956,
          "end_at": 347611.735647,
          "duration": 0.0006910000229254365,
          "detail": {
            "method": "POST",
            "url": "https://example.com",
            "lib": "curl"
          }
        }
      ]
    }
  },
  {
    "scope": "Analytics::Upload associations",
    "name": "passes",
    "location": "./spec/models/analytics/upload_spec.rb:56",
    "file_name": "./spec/models/analytics/upload_spec.rb",
    "result": "passed",
    "history": {
      "start_at": 347611.724809,
      "end_at": 347612.451041,
      "duration": 0.726232000044547,
      "children": [
        {
          "section": "http",
          "start_at": 347611.734956,
          "end_at": 347611.735647,
          "duration": 0.0006910000229254365,
          "detail": {
            "method": "GET",
            "url": "https://example.com",
            "lib": "curl"
          }
        }
      ]
    }
  }
]
```
