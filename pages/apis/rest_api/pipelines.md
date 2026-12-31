# Pipelines API

The pipelines API endpoint consists of several endpoints that allow you to manage:

- Pipelines, along with their [builds](/docs/apis/rest-api/builds) and [schedules](/docs/apis/rest-api/pipeline-schedules).
- A build's [annotations](/docs/apis/rest-api/annotations), [artifacts](/docs/apis/rest-api/artifacts), and [jobs](/docs/apis/rest-api/jobs).

This section of the REST API documentation also contains several other endpoints that allow you to manage other aspects of Buildkite functionality associated with your pipelines, such as:

- [Clusters](/docs/apis/rest-api/clusters), including the management of [queues](/docs/apis/rest-api/clusters/queues), [agent tokens](/docs/apis/rest-api/clusters/agent-tokens), [cluster maintainers](/docs/apis/rest-api/clusters/maintainers), and [Buildkite secrets](/docs/apis/rest-api/clusters/secrets).
- [Agents](/docs/apis/rest-api/agents) themselves.

## Pipeline data model

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>id</code></th>
    <td>UUID of the pipeline</td></tr>
  <tr>
    <th><code>graphql_id</code></th>
    <td><a href="/docs/apis/graphql-api#graphql-ids">GraphQL ID</a> of the pipeline</td></tr>
  <tr>
    <th><code>url</code></th>
    <td>Canonical API URL of the pipeline</td>
  </tr>
  <tr>
    <th><code>web_url</code></th>
    <td>URL of the pipeline on Buildkite</td>
  </tr>
  <tr>
    <th><code>name</code></th>
    <td>Name of the pipeline</td>
  </tr>
  <tr>
    <th><code>description</code></th>
    <td>Description of the pipeline</td>
  </tr>
  <tr>
    <th><code>slug</code></th>
    <td>URL slug of the pipeline</td>
  </tr>
  <tr>
    <th><code>repository</code></th>
    <td>URL of the source code repository</td>
  </tr>
  <tr>
    <th><code>cluster_id</code></th>
    <td>UUID of the cluster the pipeline belongs to (if using clusters)</td>
  </tr>
  <tr>
    <th><code>branch_configuration</code></th>
    <td>Branch filter pattern for limiting which branches trigger builds</td>
  </tr>
  <tr>
    <th><code>clone_mirror_url</code></th>
    <td>Optional repository URL that agents use as a Git clone mirror. When set, agents receive this URL in <code>BUILDKITE_GIT_REMOTE_MIRROR_URL</code>.</td>
  </tr>
  <tr>
    <th><code>default_branch</code></th>
    <td>Default branch for the pipeline</td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds</code></th>
    <td>Whether to skip intermediate builds on the same branch (<code>true</code>, <code>false</code>)</td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds_filter</code></th>
    <td>Branch filter pattern for skip queued builds behavior</td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds</code></th>
    <td>Whether to cancel running builds when a new build is created on the same branch (<code>true</code>, <code>false</code>)</td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds_filter</code></th>
    <td>Branch filter pattern for cancel running builds behavior</td>
  </tr>
  <tr>
    <th><code>allow_rebuilds</code></th>
    <td>Whether rebuilds are allowed (<code>true</code>, <code>false</code>)</td>
  </tr>
  <tr>
    <th><code>provider</code></th>
    <td>Source control provider settings (includes <code>id</code>, <code>webhook_url</code>, and <code>settings</code>)</td>
  </tr>
  <tr>
    <th><code>builds_url</code></th>
    <td>API URL for the pipeline's builds</td>
  </tr>
  <tr>
    <th><code>badge_url</code></th>
    <td>URL for the pipeline's build status badge</td>
  </tr>
  <tr>
    <th><code>created_by</code></th>
    <td>User who created the pipeline</td>
  </tr>
  <tr>
    <th><code>created_at</code></th>
    <td>When the pipeline was created</td>
  </tr>
  <tr>
    <th><code>archived_at</code></th>
    <td>When the pipeline was archived (if archived)</td>
  </tr>
  <tr>
    <th><code>env</code></th>
    <td>Environment variables configured for the pipeline</td>
  </tr>
  <tr>
    <th><code>scheduled_builds_count</code></th>
    <td>Number of currently scheduled builds</td>
  </tr>
  <tr>
    <th><code>running_builds_count</code></th>
    <td>Number of currently running builds</td>
  </tr>
  <tr>
    <th><code>scheduled_jobs_count</code></th>
    <td>Number of currently scheduled jobs</td>
  </tr>
  <tr>
    <th><code>running_jobs_count</code></th>
    <td>Number of currently running jobs</td>
  </tr>
  <tr>
    <th><code>waiting_jobs_count</code></th>
    <td>Number of jobs waiting for agents</td>
  </tr>
  <tr>
    <th><code>visibility</code></th>
    <td>Visibility of the pipeline: <code>private</code> or <code>public</code></td>
  </tr>
  <tr>
    <th><code>steps</code></th>
    <td>Array of step configurations (for non-YAML pipelines)</td>
  </tr>
  <tr>
    <th><code>configuration</code></th>
    <td>YAML pipeline configuration (for YAML pipelines)</td>
  </tr>
</tbody>
</table>

> 📘 Clone mirror availability
> Clone mirrors must be enabled for your organization. When enabled, responses return <code>clone_mirror_url</code> as <code>null</code> for pipelines without a configured mirror. When disabled, responses omit the property for pipelines without a configured mirror but continue to return previously configured mirror URLs. Create and update requests reject <code>clone_mirror_url</code> values that are not blank when the feature is disabled. You can submit <code>null</code> or an empty string to remove an existing mirror even when the feature is disabled.

## List pipelines

Returns a [paginated list](<%= paginated_resource_docs_url %>) of an organization's pipelines.

> 📘
> Filtering pipelines by creation date sorts results from newest to oldest.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines"
```

```json
[
  {
    "id": "849411f9-9e6d-4739-a0d8-e247088e9b52",
    "graphql_id": "UGlwZWxpbmUtLS1lOTM4ZGQxYy03MDgwLTQ4ZmQtOGQyMC0yNmQ4M2E0ZjNkNDg=",
    "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline",
    "web_url": "https://buildkite.com/acme-inc/my-pipeline",
    "name": "My Pipeline",
    "slug": "my-pipeline",
    "repository": "git@github.com:acme-inc/my-pipeline.git",
    "branch_configuration": null,
    "default_branch": "main",
    "provider": {
      "id": "github",
      "webhook_url": "https://webhook.buildkite.com/deliver/xxx",
      "settings": {
        "publish_commit_status": true,
        "build_pull_requests": true,
        "build_pull_request_forks": false,
        "build_tags": false,
        "publish_commit_status_per_step": false,
        "repository": "acme-inc/my-pipeline",
        "trigger_mode": "code"
      }
    },
    "skip_queued_branch_builds": false,
    "skip_queued_branch_builds_filter": null,
    "cancel_running_branch_builds": false,
    "cancel_running_branch_builds_filter": null,
    "builds_url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/builds",
    "badge_url": "https://badge.buildkite.com/58b3da999635d0ad2daae5f784e56d264343eb02526f129bfb.svg",
    "created_by": {
      "id": "3d3c3bf0-7d58-4afe-8fe7-b3017d5504de",
      "graphql_id": "VXNlci0tLTNkM2MzYmYwLTdkNTgtNGFmZS04ZmU3LWIzMDE3ZDU1MDRkZQo=",
      "name": "Keith Pitt",
      "email": "keith@buildkite.com",
      "avatar_url": "https://www.gravatar.com/avatar/e14f55d3f939977cecbf51b64ff6f861",
      "created_at": "2013-08-29T10:10:03.000Z"
    },
    "created_at": "2013-09-03 13:24:38 UTC",
    "archived_at": null,
    "scheduled_builds_count": 0,
    "running_builds_count": 0,
    "scheduled_jobs_count": 0,
    "running_jobs_count": 0,
    "waiting_jobs_count": 0,
    "visibility": "private",
    "steps": [
      {
        "type": "script",
        "name": "Test :white_check_mark:",
        "command": "script/test.sh",
        "artifact_paths": "results/*",
        "branch_configuration": "main feature/*",
        "env": { },
        "timeout_in_minutes": null,
        "agent_query_rules": [ ]
      }
    ],
    "env": {
    }
  }
]
```

Optional [query string parameters](/docs/api#query-string-parameters):

<table>
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>Filters the results by the pipeline name. Supports partial matches and is case insensitive.<p class="Docs__api-param-eg"><em>Example:</em> <code>?name=agent</code></p></td>
  </tr>
  <tr>
    <th><code>repository</code></th>
    <td>Filters the results by the repository URL of the source repository. Supports partial matches and is case insensitive.<p class="Docs__api-param-eg"><em>Example:</em> <code>?repository=agent</code></p></td>
  </tr>
  <tr>
    <th><code>cluster_id</code></th>
    <td>Returns only pipelines in the specified cluster. Provide a single cluster UUID. An invalid UUID returns <code>422 Unprocessable Entity</code>.<p class="Docs__api-param-eg"><em>Example:</em> <code>?cluster_id={cluster.id}</code></p></td>
  </tr>
  <tr>
    <th><code>archived</code></th>
    <td>Set to <code>true</code> to return only archived pipelines or <code>false</code> to return only active pipelines. Omit this parameter to return both.<p class="Docs__api-param-eg"><em>Example:</em> <code>?archived=false</code></p></td>
  </tr>
</tbody>
</table>

> 📘 Webhook URL
> The response only includes a webhook URL in `provider.webhook_url` if the user has edit permissions for the pipeline and the API access token has the `write_pipelines` scope. Otherwise, the field returns with an empty string.

Required scope: `read_pipelines`

Success response: `200 OK`

## Get a pipeline

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}"
```

```json
{
  "id": "849411f9-9e6d-4739-a0d8-e247088e9b52",
  "graphql_id": "UGlwZWxpbmUtLS1lOTM4ZGQxYy03MDgwLTQ4ZmQtOGQyMC0yNmQ4M2E0ZjNkNDg=",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline",
  "web_url": "https://buildkite.com/acme-inc/my-pipeline",
  "name": "My Pipeline",
  "description": "This pipeline is amazing! :tada:",
  "slug": "my-pipeline",
  "repository": "git@github.com:acme-inc/my-pipeline.git",
  "branch_configuration": null,
  "default_branch": "main",
  "provider": {
    "id": "github",
    "webhook_url": "https://webhook.buildkite.com/deliver/xxx",
    "settings": {
      "publish_commit_status": true,
      "build_pull_requests": true,
      "build_pull_request_forks": false,
      "build_tags": false,
      "publish_commit_status_per_step": false,
      "repository": "acme-inc/my-pipeline",
      "trigger_mode": "code"
    }
  },
  "skip_queued_branch_builds": false,
  "skip_queued_branch_builds_filter": null,
  "cancel_running_branch_builds": false,
  "cancel_running_branch_builds_filter": null,
  "builds_url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/builds",
  "badge_url": "https://badge.buildkite.com/58b3da999635d0ad2daae5f784e56d264343eb02526f129bfb.svg",
  "created_by": {
    "id": "3d3c3bf0-7d58-4afe-8fe7-b3017d5504de",
    "graphql_id": "VXNlci0tLTNkM2MzYmYwLTdkNTgtNGFmZS04ZmU3LWIzMDE3ZDU1MDRkZQo=",
    "name": "Keith Pitt",
    "email": "keith@buildkite.com",
    "avatar_url": "https://www.gravatar.com/avatar/e14f55d3f939977cecbf51b64ff6f861",
    "created_at": "2013-08-29T10:10:03.000Z"
  },
  "created_at": "2013-09-03 13:24:38 UTC",
  "archived_at": null,
  "scheduled_builds_count": 0,
  "running_builds_count": 0,
  "scheduled_jobs_count": 0,
  "running_jobs_count": 0,
  "waiting_jobs_count": 0,
  "visibility": "private"
  "steps": [
    {
      "type": "script",
      "name": "Test :white_check_mark:",
      "command": "script/test.sh",
      "artifact_paths": "results/*",
      "branch_configuration": "main feature/*",
      "env": { },
      "timeout_in_minutes": null,
      "agent_query_rules": [ ]
    }
  ],
  "env": {
  }
}
```

> 📘 Webhook URL
> The response only includes a webhook URL in `provider.webhook_url` if the user has edit permissions for the pipeline and the API access token has the `write_pipelines` scope. Otherwise, the field returns with an empty string.

Required scope: `read_pipelines`

Success response: `200 OK`

## Create a YAML pipeline

YAML pipelines are the recommended way to [manage your pipelines](/docs/pipelines/tutorials/pipeline-upgrade). To create a YAML pipeline using this endpoint, set the `configuration` key in your json request body to the YAML you want in your pipeline.

For GitHub Actions Compatibility, prefer [GitHub Actions setup in the Buildkite interface](/docs/pipelines/migration/run-github-actions-workflows#add-a-github-actions-workflow-to-a-pipeline-create-a-github-actions-pipeline). To provision the equivalent using this API, [create the pipeline with the GitHub Actions provider settings, then create its dedicated pipeline trigger](/docs/pipelines/migration/run-github-actions-workflows#add-a-github-actions-workflow-to-a-pipeline-configure-an-equivalent-pipeline-manually). This endpoint doesn't create the trigger or its signed repository webhook automatically.

For example, to create a pipeline called `"My Pipeline"` containing the following command step

```yaml
steps:
 - command: "script/release.sh"
   name: "Build \:package\:"
```

make the following POST request, substituting your organization slug instead of `{org.slug}`. Make sure to escape the quotes (`"`) in your YAML, and  to replace line breaks with `\n`:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines" \
  -H "Content-Type: application/json" \
  -d '{
      "name": "My Pipeline X",
      "cluster_id": "xxx",
      "repository": "git@github.com:acme-inc/my-pipeline.git",
      "configuration": "env:\n \"FOO\": \"bar\"\nsteps:\n - command: \"script/release.sh\"\n   \"name\": \"Build :package:\""
    }'
```

> 📘
> When setting pipeline configuration using the API, you must pass in a string that Buildkite parses as valid YAML, escaping quotes and line breaks.
> To avoid writing an entire YAML file in a single string, you can place a <code>pipeline.yml</code> file in a <code>.buildkite</code> directory at the root of your repo, and use the <code>pipeline upload</code> command in your configuration to tell Buildkite where to find it. This means you only need the following:
> <code>"configuration": "steps:\n - command: \"buildkite-agent pipeline upload\""</code>


The response contains information about your new pipeline:

```json
{
  "id": "ad93b461-96ab-4a1e-9281-260ead506a0e",
  "graphql_id": "UGlwZWxpbmUtLS1hZDkzYjQ2MS05NmFiLTRhMWUtOTI4MS0yNjBlYWQ1MDZhMGU=",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline-x",
  "web_url": "https://buildkite.com/acme-inc/my-pipeline-x",
  "name": "My Pipeline X",
  "description": null,
  "slug": "my-pipeline-x",
  "repository": "git@github.com:acme-inc/my-pipeline.git",
  "cluster_id": null,
  "pipeline_template_uuid": null,
  "branch_configuration": null,
  "default_branch": "main",
  "skip_queued_branch_builds": false,
  "skip_queued_branch_builds_filter": null,
  "cancel_running_branch_builds": false,
  "cancel_running_branch_builds_filter": null,
  "allow_rebuilds": true,
  "provider": {
    "id": "github",
    "settings": {
      "trigger_mode": "code",
      "build_pull_requests": true,
      "pull_request_branch_filter_enabled": false,
      "skip_builds_for_existing_commits": false,
      "skip_pull_request_builds_for_existing_commits": true,
      "build_pull_request_ready_for_review": false,
      "build_pull_request_labels_changed": false,
      "build_pull_request_forks": false,
      "prefix_pull_request_fork_branch_names": true,
      "build_branches": true,
      "build_tags": false,
      "cancel_deleted_branch_builds": false,
      "publish_commit_status": true,
      "publish_commit_status_per_step": false,
      "separate_pull_request_statuses": false,
      "publish_blocked_as_pending": false,
      "use_step_key_as_commit_status": false,
      "filter_enabled": false,
      "repository": "acme-inc/my-pipeline"
    },
    "webhook_url": "https://webhook.buildkite.com/deliver/fe08e0f823297a158fc4ca2bfddd6ea3ced92b5167a658a0bb"
  },
  "builds_url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline-x/builds",
  "badge_url": "https://badge.buildkite.com/05bf6d997d16c993ae6180ed7d85d29c9be8f8d8f37ac96477.svg",
  "created_by": {
    "id": "3cc415b8-3d63-4b9a-acb0-c120dbcb231c",
    "graphql_id": "VXNlci0tLTNjYzQxNWI4LTNkNjMtNGI5YS1hY2IwLWMxMjBkYmNiMjMxYw==",
    "name": "Sam Wright",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/3536621b97b6d9d39488202709317051",
    "created_at": "2020-02-14T16:57:23.153Z"
  },
  "created_at": "2021-05-06T14:54:21.088Z",
  "archived_at": null,
  "env": {
    "FOO": "bar"
  },
  "scheduled_builds_count": 0,
  "running_builds_count": 0,
  "scheduled_jobs_count": 0,
  "running_jobs_count": 0,
  "waiting_jobs_count": 0,
  "visibility": "private",
  "tags": null,
  "configuration": "env:\n \"FOO\": \"bar\"\n\"steps\":\n - command: \"script/release.sh\"\n   \"name\": \"Build :package:\"",
  "steps": [{
    "type": "script",
    "name": "Build :package:",
    "command": "script/release.sh",
    "artifact_paths": null,
    "branch_configuration": null,
    "env": {},
    "timeout_in_minutes": null,
    "agent_query_rules": [],
    "concurrency": null,
    "parallelism": null
  }]
}
```

Required [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>The name of the pipeline.<p class="Docs__api-param-eg"><em>Example:</em> <code>"New Pipeline"</code></p></td>
  </tr>
  <tr>
    <th><code>cluster_id</code></th>
    <td>The ID value of the cluster the pipeline will be associated with.<p class="Docs__api-param-eg"><em>Example:</em> <code>"018e5a22-d14c-7085-bb28-db0f83f43a1c"</code></p></td>
  </tr>
  <tr>
    <th><code>repository</code></th>
    <td>The repository URL.<p class="Docs__api-param-eg"><em>Example:</em> <code>"git@github.com:acme-inc/my-pipeline.git"</code></p></td>
  </tr>
  <tr>
    <th><code>configuration</code></th>
    <td>The YAML pipeline that consists of the build pipeline steps. Must be non-empty. A missing or blank value returns a <code>422</code> error. Pipelines using a <a href="/docs/apis/rest-api/pipeline-templates">pipeline template</a> for their steps do not need to supply this field.<p class="Docs__api-param-eg"><em>Example:</em> <code>"steps:\n - command: \"script/release.sh\"\n"</code></td>
  </tr>
  </tbody>
</table>

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>allow_rebuilds</code></th>
    <td>
      <p>Enables rebuilding of existing builds.</p>
      <p><em>Example:</em> <code>false</code><br><em>Default:</em> <code>true</code></p>
    </td>
  </tr>
  <tr>
    <th><code>branch_configuration</code></th>
    <td>
      <p>A <a href="/docs/pipelines/configure/workflows/branch-configuration#pipeline-level-branch-filtering">branch filter pattern</a> to limit which pushed branches trigger builds on this pipeline.</p>
      <p><em>Example:</em> <code>"main feature/*"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds</code></th>
    <td>
      <p>Cancel intermediate builds. When a new build is created on a branch, any previous builds that are running on the same branch will be automatically canceled.</p>
      <p><em>Example:</em> <code>true</code><br><em>Default:</em> <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds_filter</code></th>
    <td>
      <p>A <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch filter pattern</a> to limit which branches intermediate build canceling applies to.</p>
      <p><em>Example:</em> <code>"develop prs/*"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>clone_mirror_url</code></th>
    <td>
      <p>An optional repository URL for agents to use as a Git clone mirror. When set, agents receive this URL in <code>BUILDKITE_GIT_REMOTE_MIRROR_URL</code>. The URL must not contain credentials, query parameters, or fragments.</p>
      <p><em>Example:</em> <code>"git@mirror.example.com:acme/my-pipeline.git"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>color</code></th>
    <td>
      <p>A color hex code to represent this pipeline.</p>
      <p><em>Example:</em> <code>"#FF5733"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>default_branch</code></th>
    <td>
      <p>The name of the branch to prefill when new builds are created or triggered in Buildkite. It is also used to filter the builds and metrics shown on the Pipelines page.</p>
      <p><em>Example:</em> <code>"main"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>default_command_step_timeout</code></th>
    <td>
      <p>The default timeout in minutes for all command steps in this pipeline. This can still be overridden in any command step.</p>
      <p><em>Example:</em> <code>30</code></p>
    </td>
  </tr>
  <tr>
    <th><code>description</code></th>
    <td>
      <p>The pipeline description.</p>
      <p><em>Example:</em> <code>"\:package\: A testing pipeline"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>emoji</code></th>
    <td>
      <p>An emoji to represent this pipeline.</p>
      <p><em>Example:</em> <code>"\:rocket\:"</code> (will be rendered as "🚀")</p>
    </td>
  </tr>
  <tr>
    <th><code>maximum_command_step_timeout</code></th>
    <td>
      <p>The maximum timeout in minutes for all command steps in this pipeline. Any command step without a timeout or with a timeout greater than this value will be capped at this limit.</p>
      <p><em>Example:</em> <code>120</code></p>
    </td>
  </tr>
  <tr>
    <th><code>pipeline_template_uuid</code></th>
    <td>The UUID of the <a href="/docs/apis/rest-api/pipeline-templates">pipeline template</a> the pipeline should run with. Set to <code>null</code> to remove the pipeline template from the pipeline.<p class="Docs__api-param-eg"><em>Example:</em> <code>"018e5a22-d14c-7085-bb28-db0f83f43a1c"</code></p>
  </tr>
  <tr>
    <th><code>provider_settings</code></th>
    <td>
      <p>The source provider settings. See the <a href="#provider-settings-properties">Provider Settings</a> section for accepted properties.</p>
      <p><em>Example:</em> <code>{ "publish_commit_status": true, "build_pull_request_forks": true }</code></p>
    </td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds</code></th>
    <td>
      <p>Skip intermediate builds. When a new build is created on a branch, any previous builds that haven't yet started on the same branch will be automatically marked as skipped.</p>
      <p><em>Example:</em> <code>true</code><br><em>Default:</em> <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds_filter</code></th>
    <td>
      <p>A <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch filter pattern</a> to limit which branches intermediate build skipping applies to.</p>
      <p><em>Example:</em> <code>"!main"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>slug</code></th>
    <td>
      <p>A custom identifier for the pipeline. If provided, this slug will be used as the pipeline's URL path instead of automatically converting the pipeline name. If the value is <code>null</code>, the pipeline name will be used to generate the slug.</p>
      <p><em>Example:</em> <code>"my-custom-pipeline-slug"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>tags</code></th>
    <td>
      <p>An array of strings representing <a href="/docs/pipelines/configure/tags">tags</a> to add to this pipeline. Emojis, using the <code>:emoji:</code> string syntax, are also supported.</p>
      <p><em>Example:</em><code>["\:terraform\:", "testing"]</code></p>
    </td>
  </tr>
  <tr>
    <th><code>teams</code></th>
    <td>
      <p>An array of team UUIDs to add this pipeline to. Allows you to specify the access level for the pipeline in a team. The available access level options are:
      <ul>
        <li><code>read_only</code></li>
        <li><code>build_and_read</code></li>
        <li><code>manage_build_and_read</code></li>
      </ul>
      You can find your team's UUID either using the <a href="/docs/apis/graphql-api">GraphQL API</a>, or on the Settings page for a team. This property is only available if your organization has enabled Teams. Once your organization enables Teams, only administrators can create pipelines without providing team UUIDs. Replaces deprecated <code>team_uuids</code> parameter.</p>
      <p><em>Example:</em></p>
      <%= render_markdown text: %{
```javascript
teams: {
  "14e9501c-69fe-4cda-ae07-daea9ca3afd3": "read_only"
  "3f195bcd-28f2-4e1a-bcff-09f3543e5abf": "build_and_read"
  "5b6c4a01-8e4f-49a3-bf88-be0d47ef9c0a": "manage_build_and_read"
}
```} %>
    </td>
  </tr>
  <tr>
    <th><code>visibility</code></th>
    <td>
      <p>Whether the pipeline is visible to everyone, including users outside this organization. <p class="Docs__api-param-eg"><em>Example:</em> <code>"public"</code><br><em>Default:</em> <code>"private"</code></p>
    </td>
  </tr>
</tbody>
</table>

Required scope: `write_pipelines`

Success response: `201 Created`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Validation Failed", "errors": [ ... ] }</code>. When <code>configuration</code> is missing or blank, the error includes <code>{ "field": "configuration", "code": "Step configuration is missing, expected `steps: { yaml: \"...\" }`" }</code>.</td>
  </tr>
</tbody>
</table>

### Deriving a pipeline slug from the pipeline's name

<%= render_markdown partial: 'platform/deriving_a_pipeline_slug_from_the_pipelines_name' %>

Any attempt to create a new pipeline with a name that matches an existing pipeline's name results in an error.

## Create a visual step pipeline

YAML pipelines are the recommended way to [manage your pipelines](/docs/pipelines/tutorials/pipeline-upgrade) but if you're still using visual steps you can add them by setting the `steps` key in your json request body to an array of steps:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Pipeline",
    "cluster_id": "xxx",
    "repository": "git@github.com:acme-inc/my-pipeline.git",
    "steps": [
      {
        "type": "script",
        "name": "Build \:package\:",
        "command": "script/release.sh"
      },
      {
        "type": "waiter"
      },
      {
        "type": "script",
        "name": "Test \:wrench\:",
        "command": "script/release.sh",
        "artifact_paths": "log/*"
      },
      {
        "type": "manual",
        "label": "Deploy"
      },
      {
        "type": "script",
        "name": "Release \:rocket\:",
        "command": "script/release.sh",
        "branch_configuration": "main",
        "env": {
          "AMAZON_S3_BUCKET_NAME": "my-pipeline-releases"
        },
        "timeout_in_minutes": 10,
        "agent_query_rules": ["aws=true"]
      },
      {
        "type": "trigger",
        "label": "Deploy \:ship\:",
        "trigger_project_slug": "deploy",
        "trigger_commit": "HEAD",
        "trigger_branch": "main",
        "trigger_async": true
      }
    ]
  }'
```

The response contains information about your new pipeline:

```json
{
  "id": "14e9501c-69fe-4cda-ae07-daea9ca3afd3",
  "graphql_id": "UGlwZWxpbmUtLS1lOTM4ZGQxYy03MDgwLTQ4ZmQtOGQyMC0yNmQ4M2E0ZjNkNDg=",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline",
  "web_url": "https://buildkite.com/acme-inc/my-pipeline",
  "name": "My Pipeline",
  "description": null,
  "slug": "my-pipeline",
  "repository": "git@github.com:acme-inc/my-pipeline.git",
  "branch_configuration": null,
  "default_branch": "main"
  "provider": {
    "id": "github",
    "webhook_url": "https://webhook.buildkite.com/deliver/xxx",
    "settings": {
      "publish_commit_status": true,
      "build_pull_requests": true,
      "build_pull_request_forks": false,
      "build_tags": false,
      "publish_commit_status_per_step": false,
      "repository": "acme-inc/my-pipeline",
      "trigger_mode": "code"
    }
  },
  "skip_queued_branch_builds": false,
  "skip_queued_branch_builds_filter": null,
  "cancel_running_branch_builds": false,
  "cancel_running_branch_builds_filter": null,
  "builtype": "script",
      "name": "Build \:package\:",
      "command": "script/release.sh",
      "artifact_paths": null,
      "branch_configuration": null,
      "env": {},
      "timeout_in_minutes": null,
      "agent_query_rules": [],
      "concurrency": null,
      "parallelism": null
    },
    {
      "type": "waiter"
    },
    {
      "type": "script",
      "name": "Test \:wrench\:",
      "command": "script/release.sh",
      "artifact_paths": "log/*",
      "branch_configuration": null,
      "env": {},
      "timeout_in_minutes": null,
      "agent_query_rules": [

      ],
      "concurrency": null,
      "parallelism": null
    },
    {
      "type": "manual",
      "label": "Deploy"
    },
    {
      "type": "script",
      "name": "Release \:rocket\:",
      "command": "script/release.sh",
      "artifact_paths": null,
      "branch_configuration": "main",
      "env": {
        "AMAZON_S3_BUCKET_NAME": "my-pipeline-releases"
      },
      "timeout_in_minutes": 10,
      "agent_query_rules": [
        "aws=true"
      ],
      "concurrency": null,
      "parallelism": null
    },
    {
      "type": "trigger",
      "label": "Deploy \:ship\:",
      "pipeline": "deploy",
      "build": {
        "message": null,
        "branch": "main",
        "commit": "HEAD",
        "env": null
      },
      "async": true,
      "branch_configuration": null,
      "concurrency": null,
      "parallelism": null
    }
  ],
  "env": {
  },
  "scheduled_builds_count": 0,
  "running_builds_count": 0,
  "scheduled_jobs_count": 0,
  "running_jobs_count": 0,
  "waiting_jobs_count": 0,
  "visibility": "private"
}
```

The resulting pipeline:

<%= image 'pipeline-example.png', alt: 'Image of the pipeline steps that are created in the Buildkite UI', width: 974/2, height: 90/2 %>

Required [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>The name of the pipeline.<p class="Docs__api-param-eg"><em>Example:</em> <code>"New Pipeline"</code></p></td>
  </tr>
  <tr>
    <th><code>cluster_id</code></th>
    <td>The ID value of the cluster the pipeline will be associated with.<p class="Docs__api-param-eg"><em>Example:</em> <code>"018e5a22-d14c-7085-bb28-db0f83f43a1c"</code></p></td>
  </tr>
  <tr>
    <th><code>repository</code></th>
    <td>The repository URL.<p class="Docs__api-param-eg"><em>Example:</em> <code>"git@github.com:acme-inc/my-pipeline.git"</code></p></td>
  </tr>
  <tr>
    <th><code>steps</code></th>
    <td>
      An array of the build pipeline steps.<p class="Docs__api-param-eg"><em>Script:</em> <code>{ "type": "script", "name": "Script", "command": "command.sh" }</code></p><p class="Docs__api-param-eg"><em>Wait for all previous steps to finish:</em> <code>{ "type": "waiter" }</code></p><p class="Docs__api-param-eg"><em>Block pipeline (see the <a href="/docs/apis/rest-api/jobs#unblock-a-job">job unblock API</a>):</em> <code>{ "type": "manual" }</code>
    </td>
  </tr>
  </tbody>
</table>

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>branch_configuration</code></th>
    <td>
      <p>A <a href="/docs/pipelines/configure/workflows/branch-configuration#pipeline-level-branch-filtering">branch filter pattern</a> to limit which pushed branches trigger builds on this pipeline.</p>
      <p><em>Example:</em> <code>"main feature/*"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds</code></th>
    <td>
      <p>Cancel intermediate builds. When a new build is created on a branch, any previous builds that are running on the same branch will be automatically canceled.</p>
      <p><em>Example:</em> <code>true</code><br><em>Default:</em> <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds_filter</code></th>
    <td>
      <p>A <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch filter pattern</a> to limit which branches intermediate build canceling applies to.</p>
      <p><em>Example:</em> <code>"develop prs/*"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>clone_mirror_url</code></th>
    <td>
      <p>An optional repository URL for agents to use as a Git clone mirror. When set, agents receive this URL in <code>BUILDKITE_GIT_REMOTE_MIRROR_URL</code>. The URL must not contain credentials, query parameters, or fragments.</p>
      <p><em>Example:</em> <code>"git@mirror.example.com:acme/my-pipeline.git"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>default_branch</code></th>
    <td>
      <p>The name of the branch to prefill when new builds are created or triggered in Buildkite. It is also used to filter the builds and metrics shown on the Pipelines page.</p>
      <p><em>Example:</em> <code>"main"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>description</code></th>
    <td>
      <p>The pipeline description.</p>
      <p><em>Example:</em> <code>":package: A testing pipeline"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>env</code></th>
    <td>
      <p>The pipeline environment variables.</p>
      <p><em>Example:</em> <code>{"KEY":"value"}</code></p>
    </td>
  </tr>
  <tr>
    <th><code>pipeline_template_uuid</code></th>
    <td>The UUID of the <a href="/docs/apis/rest-api/pipeline-templates">pipeline template</a> the pipeline should run with. Set to <code>null</code> to remove the pipeline template from the pipeline.
    <p class="Docs__api-param-eg"><em>Example:</em> <code>"018e5a22-d14c-7085-bb28-db0f83f43a1c"</code></p>
  </tr>
  <tr>
    <th><code>provider_settings</code></th>
    <td>
      <p>The source provider settings. See the <a href="#provider-settings-properties">Provider Settings</a> section for accepted properties.</p>
      <p><em>Example:</em> <code>{ "publish_commit_status": true, "build_pull_request_forks": true }</code></p>
    </td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds</code></th>
    <td>
      <p>Skip intermediate builds. When a new build is created on a branch, any previous builds that haven't yet started on the same branch will be automatically marked as skipped.</p>
      <p><em>Example:</em> <code>true</code><br><em>Default:</em> <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds_filter</code></th>
    <td>
      <p>A <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch filter pattern</a> to limit which branches intermediate build skipping applies to.</p>
      <p><em>Example:</em> <code>"!main"</code><br><em>Default:</em> <code>null</code></p>
    </td>
  </tr>
  <tr>
    <th><code>slug</code></th>
    <td>
      <p>A custom identifier for the pipeline. If provided, this slug will be used as the pipeline's URL path instead of automatically converting the pipeline name. If the value is <code>null</code>, the pipeline name will be used to generate the slug.</p>
      <p><em>Example:</em> <code>"my-custom-pipeline-slug"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>tags</code></th>
    <td>
      <p>An array of strings representing <a href="/docs/pipelines/configure/tags">tags</a> to add to this pipeline. Emojis, using the <code>:emoji:</code> string syntax, are also supported.</p>
      <p><em>Example:</em><code>["\:terraform\:", "testing"]</code></p>
    </td>
  </tr>
  <tr>
    <th><code>teams</code></th>
    <td>
      <p>An array of team UUIDs to add this pipeline to. Allows you to specify the access level for the pipeline in a team. The available access level options are:
      <ul>
        <li><code>read_only</code></li>
        <li><code>build_and_read</code></li>
        <li><code>manage_build_and_read</code></li>
      </ul>
      You can find your team's UUID either using the <a href="/docs/apis/graphql-api">GraphQL API</a>, or on the Settings page for a team. This property is only available if your organization has enabled Teams. Once your organization enables Teams, only administrators can create pipelines without providing team UUIDs. Replaces deprecated <code>team_uuids</code> parameter.</p>
      <p><em>Example:</em></p>
      <%= render_markdown text: %{
```javascript
teams: {
  "14e9501c-69fe-4cda-ae07-daea9ca3afd3": "read_only",
  "5b6c4a01-8e4f-49a3-bf88-be0d47ef9c0a": "manage_build_and_read"
}
```} %>
    </td>
  </tr>
</tbody>
</table>

Required scope: `write_pipelines`

Success response: `201 Created`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Validation Failed", "errors": [ ... ] }</code></td>
  </tr>
</tbody>
</table>

## Update a pipeline

Updates one or more properties of an existing pipeline.

To update a pipeline's YAML steps, make a PATCH request to the `pipelines` endpoint, passing the `configuration` attribute in the request body:


```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PATCH "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}" \
  -H "Content-Type: application/json" \
  -d '{
    "repository": "git@github.com:acme-inc/new-repo.git",
    "configuration": "steps:\n  - command: \"new.sh\"\n    agents:\n    - \"myqueue=true\"",
    "tags": ["\:terraform\:", "testing"]
  }'
```

> 🚧
> Two attributes below behave differently for YAML pipelines. This endpoint ignores `env`. To set environment variables, get the current `configuration` for the pipeline, add or update the top-level `env` key, then PATCH the complete `configuration` back. This endpoint only rejects `steps` with a `422` error when `configuration` is absent from the request. If both are present, it ignores `steps` and applies `configuration` instead. Neither restriction applies to [visual step pipelines](#create-a-visual-step-pipeline), where `env` and `steps` are top-level, persisted settings.


```json
{
  "id": "14e9501c-69fe-4cda-ae07-daea9ca3afd3",
  "graphql_id": "UGlwZWxpbmUtLS1lOTM4ZGQxYy03MDgwLTQ4ZmQtOGQyMC0yNmQ4M2E0ZjNkNDg=",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline",
  "web_url": "https://buildkite.com/acme-inc/my-pipeline",
  "name": "My Pipeline",
  "description": null,
  "slug": "my-pipeline",
  "repository": "git@github.com:acme-inc/new-repo.git",
  "branch_configuration": "main",
  "default_branch": "main"
  "provider": {
    "id": "github",
    "webhook_url": "https://webhook.buildkite.com/deliver/xxx",
    "settings": {
      "publish_commit_status": true,
      "build_pull_requests": true,
      "build_pull_request_forks": false,
      "build_tags": false,
      "publish_commit_status_per_step": false,
      "repository": "acme-inc/new-repo",
      "trigger_mode": "code"
    }
  },
  "skip_queued_branch_builds": false,
  "skip_queued_branch_builds_filter": null,
  "cancel_running_branch_builds": false,
  "cancel_running_branch_builds_filter": null,
  "builds_url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/builds",
  "badge_url": "https://badge.buildkite.com/58b3da999635d0ad2daae5f784e56d264343eb02526f129bfb.svg",
  "created_at": "2015-03-01 06:44:40 UTC",
  "archived_at": null,
  "configuration": "steps:\n  - command: \"new.sh\"\n    agents:\n    - \"something=true\"",
  "steps": [
    {
      "type": "script",
      "name": null,
      "command": "new.sh",
      "artifact_paths": null,
      "branch_configuration": null,
      "env": {},
      "timeout_in_minutes": null,
      "agent_query_rules": [
        "myqueue=true"
      ],
      "concurrency": null,
      "parallelism": null
    }
  ],
  "env": {
  },
  "scheduled_builds_count": 0,
  "running_builds_count": 0,
  "scheduled_jobs_count": 0,
  "running_jobs_count": 0,
  "waiting_jobs_count": 0,
  "visibility": "private"
}
```

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>allow_rebuilds</code></th>
    <td>
      <p>Enables rebuilding of existing builds.</p>
      <p><em>Example:</em> <code>false</code><br><em>Default:</em> <code>true</code></p>
    </td>
  </tr>
  <tr>
    <th><code>branch_configuration</code></th>
    <td>A <a href="/docs/pipelines/configure/workflows/branch-configuration#pipeline-level-branch-filtering">branch filter pattern</a> to limit which pushed branches trigger builds on this pipeline.<p class="Docs__api-param-eg"><em>Example:</em> <code>"main feature/*"</code><br><em>Default:</em> <code>null</code></p></td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds</code></th>
    <td>Cancel intermediate builds. When a new build is created on a branch, any previous builds that are running on the same branch will be automatically canceled.<p class="Docs__api-param-eg"><em>Example:</em> <code>true</code><br><em>Default:</em> <code>false</code></p></td>
  </tr>
  <tr>
    <th><code>cancel_running_branch_builds_filter</code></th>
    <td>A <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch filter pattern</a> to limit which branches intermediate build canceling applies to. <p class="Docs__api-param-eg"><em>Example:</em> <code>"develop prs/*"</code><br><em>Default:</em> <code>null</code></p></td>
  </tr>
  <tr>
    <th><code>clone_mirror_url</code></th>
    <td>An optional repository URL for agents to use as a Git clone mirror. When set, agents receive this URL in <code>BUILDKITE_GIT_REMOTE_MIRROR_URL</code>. Set to <code>null</code> to remove the mirror. The URL must not contain credentials, query parameters, or fragments.<p class="Docs__api-param-eg"><em>Example:</em> <code>"git@mirror.example.com:acme/my-pipeline.git"</code><br><em>Default:</em> <code>null</code></p></td>
  </tr>
  <tr>
    <th><code>color</code></th>
    <td>
      <p>A color hex code to represent this pipeline.</p>
      <p><em>Example:</em> <code>"#FF5733"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>cluster_id</code></th>
    <td>The ID of the <a href="/docs/pipelines/security/clusters">cluster</a> the pipeline should run in. Set to <code>null</code> to remove the pipeline from a cluster.<p class="Docs__api-param-eg"><em>Example:</em> <code>"42f1a7da-812d-4430-93d8-1cc7c33a6bcf"</code></p>
  </tr>
  <tr>
    <th><code>configuration</code></th>
    <td>The YAML pipeline that consists of the build pipeline steps. Setting this attribute replaces the entire configuration for the pipeline, so include all existing steps and settings, not just the ones you want to change.<p class="Docs__api-param-eg"><em>Example:</em> <code>"steps:\n  - command: \"new.sh\"\n    agents:\n    - \"myqueue=true\""</code></p></td>
  </tr>
  <tr>
    <th><code>default_branch</code></th>
    <td>The name of the branch to prefill when new builds are created or triggered in Buildkite.
      <p class="Docs__api-param-eg"><em>Example:</em> <code>"main"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>default_command_step_timeout</code></th>
    <td>
      <p>The default timeout in minutes for all command steps in this pipeline. This can still be overridden in any command step.</p>
      <p><em>Example:</em> <code>30</code></p>
    </td>
  </tr>
  <tr>
    <th><code>description</code></th>
    <td>The pipeline description. <p class="Docs__api-param-eg"><em>Example:</em> <code>"\:package\: A testing pipeline"</code></p></td>
  </tr>
    <tr>
    <th><code>env</code></th>
    <td>Environment variables for the pipeline. This only applies to visual step pipelines. For pipelines with YAML steps, this endpoint ignores <code>env</code>. To set environment variables, get the current <code>configuration</code> for the pipeline, add or update the top-level <code>env</code> key, then PATCH the complete <code>configuration</code> back. <p class="Docs__api-param-eg"><em>Example:</em> <code>{"KEY":"value"}</code></p></td>
  </tr>
  <tr>
    <th><code>emoji</code></th>
    <td>
      <p>An emoji to represent this pipeline.</p>
      <p><em>Example:</em> <code>"\:rocket\:"</code> (will be rendered as "🚀")</p>
    </td>
  </tr>
  <tr>
    <th><code>maximum_command_step_timeout</code></th>
    <td>
      <p>The maximum timeout in minutes for all command steps in this pipeline. Any command step without a timeout or with a timeout greater than this value will be capped at this limit.</p>
      <p><em>Example:</em> <code>120</code></p>
    </td>
  </tr>
  <tr>
    <th><code>name</code></th>
    <td>
      <p>The name of the pipeline. If you provide a new name without a <code>slug</code> parameter, the slug will be automatically updated to match the new name.</p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>"New Pipeline"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>pipeline_template_uuid</code></th>
    <td>The UUID of the <a href="/docs/apis/rest-api/pipeline-templates">pipeline template</a> the pipeline should run with. Set to <code>null</code> to remove the pipeline template from the pipeline.<p class="Docs__api-param-eg"><em>Example:</em> <code>"018e5a22-d14c-7085-bb28-db0f83f43a1c"</code></p>
  </tr>
  <tr>
    <th><code>provider_settings</code></th>
    <td>The source provider settings. See the <a href="#provider-settings-properties">Provider Settings</a> section for accepted properties. <p class="Docs__api-param-eg"><em>Example:</em> <code>{ "publish_commit_status": true, "build_pull_request_forks": true }</code></p></td>
  </tr>
  <tr>
    <th><code>repository</code></th>
    <td>The repository URL.<p class="Docs__api-param-eg"><em>Example:</em> <code>"git@github.com/org/repo.git"</code></p></td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds</code></th>
    <td>Skip intermediate builds. When a new build is created on a branch, any previous builds that haven't yet started on the same branch will be automatically marked as skipped.<p class="Docs__api-param-eg"><em>Example:</em> <code>true</code><br><em>Default:</em> <code>false</code></p></td>
  </tr>
  <tr>
    <th><code>skip_queued_branch_builds_filter</code></th>
    <td>A <a href="/docs/pipelines/configure/workflows/branch-configuration#branch-pattern-examples">branch filter pattern</a> to limit which branches intermediate build skipping applies to. <p class="Docs__api-param-eg"><em>Example:</em> <code>"!main"</code><br><em>Default:</em> <code>null</code></p></td>
  </tr>
  <tr>
    <th><code>slug</code></th>
    <td>
      <p>A custom identifier for the pipeline. This slug will be used as the pipeline's URL path. It can only contain alphanumeric characters or dashes and cannot begin with a dash.<br>
      The slug updates whenever the pipeline name changes. If you don't provide a slug when you update the pipeline name, the slug will be automatically generated from the new pipeline name.</p>
      <p><em>Example:</em> <code>"my-custom-pipeline-slug"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>steps</code></th>
    <td>
      <p>An array of visual steps to replace the existing steps in the pipeline. This only applies to visual step pipelines. For pipelines with YAML steps, this endpoint rejects <code>steps</code> with a <code>422</code> error when <code>configuration</code> is absent from the request. If both are present, it ignores <code>steps</code> and applies <code>configuration</code> instead.</p>
      <p class="Docs__api-param-eg"><em>Example:</em> <code>[{"type": "script", "name": "Build", "command": "script/release.sh"}]</code></p>
    </td>
  </tr>
  <tr>
    <th><code>tags</code></th>
    <td>
      <p>An array of strings representing <a href="/docs/pipelines/configure/tags">tags</a> to modify on this pipeline. Emojis, using the <code>:emoji:</code> string syntax, are also supported.</p>
      <p><em>Example:</em><code>["\:terraform\:", "testing"]</code></p>
    </td>
  </tr>
  <tr>
    <th><code>teams</code></th>
    <td>
      <p>An array of team UUIDs to add this pipeline to. Allows you to specify the access level for the pipeline in a team. The available access level options are:
      <ul>
        <li><code>read_only</code></li>
        <li><code>build_and_read</code></li>
        <li><code>manage_build_and_read</code></li>
      </ul>
      You can find your team's UUID either using the <a href="/docs/apis/graphql-api">GraphQL API</a>, or on the Settings page for a team. This property is only available if your organization has enabled Teams. Once your organization enables Teams, only administrators can create pipelines without providing team UUIDs. Replaces deprecated <code>team_uuids</code> parameter.</p>
      <p><em>Example:</em></p>
      <%= render_markdown text: %{
```javascript
teams: {
  "14e9501c-69fe-4cda-ae07-daea9ca3afd3": "read_only"
  "3f195bcd-28f2-4e1a-bcff-09f3543e5abf": "build_and_read"
  "5b6c4a01-8e4f-49a3-bf88-be0d47ef9c0a": "manage_build_and_read"
}
```} %>
    </td>
  </tr>
  <tr>
    <th><code>visibility</code></th>
    <td>Whether the pipeline is visible to everyone, including users outside this organization. <p class="Docs__api-param-eg"><em>Example:</em> <code>"public"</code><br><em>Default:</em> <code>"private"</code></p></td>
  </tr>
</tbody>
</table>

Required scope: `write_pipelines`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Validation Failed", "errors": [ ... ] }</code></td>
  </tr>
</tbody>
</table>

> 🚧
> To update a pipeline's teams, please use the <a href="/docs/apis/graphql-api">GraphQL API</a>.

## Archive a pipeline

Archived pipelines are read-only, and are hidden from Pipeline pages by default. Builds, build logs, and artifacts are preserved.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}/archive"
```

```json
{
  "id": "14e9501c-69fe-4cda-ae07-daea9ca3afd3",
  "graphql_id": "UGlwZWxpbmUtLS1lOTM4ZGQxYy03MDgwLTQ4ZmQtOGQyMC0yNmQ4M2E0ZjNkNDg=",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline",
  "web_url": "https://buildkite.com/acme-inc/my-pipeline",
  "name": "My Pipeline",
  "description": null,
  "slug": "my-pipeline",
  "repository": "git@github.com:acme-inc/new-repo.git",
  "branch_configuration": "main",
  "default_branch": "main"
  "provider": {
    "id": "github",
    "webhook_url": "https://webhook.buildkite.com/deliver/xxx",
    "settings": {
      "publish_commit_status": true,
      "build_pull_requests": true,
      "build_pull_request_forks": false,
      "build_tags": false,
      "publish_commit_status_per_step": false,
      "repository": "acme-inc/new-repo",
      "trigger_mode": "code"
    }
  },
  "skip_queued_branch_builds": false,
  "skip_queued_branch_builds_filter": null,
  "cancel_running_branch_builds": false,
  "cancel_running_branch_builds_filter": null,
  "builds_url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/builds",
  "badge_url": "https://badge.buildkite.com/58b3da999635d0ad2daae5f784e56d264343eb02526f129bfb.svg",
  "created_at": "2015-03-01 06:44:40 UTC",
  "archived_at": "2021-06-01 08:23:35 UTC",
  "configuration": "steps:\n  - command: \"new.sh\"\n    agents:\n    - \"something=true\"",
  "steps": [
    {
      "type": "script",
      "name": null,
      "command": "new.sh",
      "artifact_paths": null,
      "branch_configuration": null,
      "env": {},
      "timeout_in_minutes": null,
      "agent_query_rules": [
        "myqueue=true"
      ],
      "concurrency": null,
      "parallelism": null
    }
  ],
  "env": {
  },
  "scheduled_builds_count": 0,
  "running_builds_count": 0,
  "scheduled_jobs_count": 0,
  "running_jobs_count": 0,
  "waiting_jobs_count": 0,
  "visibility": "private"
}
```

Required scope: `write_pipelines`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td><code>{ "message": "Forbidden" }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Pipeline could not be archived." }</code></td>
  </tr>
</tbody>
</table>

## Unarchive a pipeline

Unarchived pipelines are editable, and are shown on the Pipeline pages.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}/unarchive"
```

```json
{
  "id": "14e9501c-69fe-4cda-ae07-daea9ca3afd3",
  "graphql_id": "UGlwZWxpbmUtLS1lOTM4ZGQxYy03MDgwLTQ4ZmQtOGQyMC0yNmQ4M2E0ZjNkNDg=",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline",
  "web_url": "https://buildkite.com/acme-inc/my-pipeline",
  "name": "My Pipeline",
  "description": null,
  "slug": "my-pipeline",
  "repository": "git@github.com:acme-inc/new-repo.git",
  "branch_configuration": "main",
  "default_branch": "main"
  "provider": {
    "id": "github",
    "webhook_url": "https://webhook.buildkite.com/deliver/xxx",
    "settings": {
      "publish_commit_status": true,
      "build_pull_requests": true,
      "build_pull_request_forks": false,
      "build_tags": false,
      "publish_commit_status_per_step": false,
      "repository": "acme-inc/new-repo",
      "trigger_mode": "code"
    }
  },
  "skip_queued_branch_builds": false,
  "skip_queued_branch_builds_filter": null,
  "cancel_running_branch_builds": false,
  "cancel_running_branch_builds_filter": null,
  "builds_url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/builds",
  "badge_url": "https://badge.buildkite.com/58b3da999635d0ad2daae5f784e56d264343eb02526f129bfb.svg",
  "created_at": "2015-03-01 06:44:40 UTC",
  "archived_at": null,
  "configuration": "steps:\n  - command: \"new.sh\"\n    agents:\n    - \"something=true\"",
  "steps": [
    {
      "type": "script",
      "name": null,
      "command": "new.sh",
      "artifact_paths": null,
      "branch_configuration": null,
      "env": {},
      "timeout_in_minutes": null,
      "agent_query_rules": [
        "myqueue=true"
      ],
      "concurrency": null,
      "parallelism": null
    }
  ],
  "env": {
  },
  "scheduled_builds_count": 0,
  "running_builds_count": 0,
  "scheduled_jobs_count": 0,
  "running_jobs_count": 0,
  "waiting_jobs_count": 0,
  "visibility": "private"
}
```

Required scope: `write_pipelines`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td><code>{ "message": "Forbidden" }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Pipeline could not be unarchived." }</code></td>
  </tr>
</tbody>
</table>

## Delete a pipeline

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}"
```

Required scope: `write_pipelines`

Success response: `204 No Content`

## Add a webhook

Create a GitHub webhook for an existing pipeline that is configured using our GitHub App. Pushes to the linked GitHub repository will trigger builds.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}/webhook"
```

Required scope: `write_pipelines`

Success response: `201 Created`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>403 Forbidden</code></th>
    <td><code>{ "message": "Forbidden" }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Auto-creating webhooks is not supported for your repository." }</code></td>
  </tr>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Webhooks could not be created for your repository." }</code>
    This error might be returned because an existing webhook has already been created for this pipeline, and the additional webhook could not be created as it is outside the intended scope of this feature.</td>
  </tr>
</tbody>
</table>

## GitHub webhook processing

These endpoints let you get, enable, or disable native incoming GitHub webhook processing for a pipeline. They are only available for GitHub and GitHub Enterprise pipelines. Your organization must be enrolled in the expanded webhook triggers feature.

These controls don't affect [GitHub Actions pipeline triggers](/docs/apis/rest-api/pipeline-triggers#create-a-pipeline-trigger-create-a-github-actions-pipeline-trigger), which process their own deliveries. When [migrating to server-side workflow dispatch](/docs/pipelines/migration/run-github-actions-workflows#migrate-to-server-side-dispatch), disable native webhook processing to avoid duplicate builds without deleting repository webhooks used by other pipelines.

> 📘 Feature availability
> These endpoints return `404 Not Found` if your organization is not enrolled in the expanded webhook triggers feature, or if the pipeline is not connected to a GitHub or GitHub Enterprise repository.

### GitHub webhook processing data model

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>url</code></th>
    <td>Canonical API URL of the GitHub webhook processing state</td>
  </tr>
  <tr>
    <th><code>enabled</code></th>
    <td>Whether incoming GitHub webhook processing is enabled for this pipeline</td>
  </tr>
  <tr>
    <th><code>disabled_at</code></th>
    <td>The time webhook processing was disabled, or <code>null</code> when enabled</td>
  </tr>
  <tr>
    <th><code>disabled_by</code></th>
    <td>The name of the user who disabled webhook processing, or <code>null</code> when enabled</td>
  </tr>
</tbody>
</table>

### Get GitHub webhook processing state

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}/github-webhooks"
```

Required scope: `read_pipelines`

Required permission: [**Full Access**](/docs/pipelines/security/permissions#manage-teams-and-permissions-pipeline-level-permissions) to the pipeline

Success response: `200 OK`

```json
{
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/github-webhooks",
  "enabled": true,
  "disabled_at": null,
  "disabled_by": null
}
```

### Enable GitHub webhook processing

Enables incoming webhook processing for the pipeline. This operation is idempotent. If webhook processing is already enabled, the endpoint returns the current state without changing it.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}/github-webhooks"
```

Required scope: `write_pipelines`

Required permission: **Full Access** to the pipeline

Success response: `200 OK`

```json
{
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/github-webhooks",
  "enabled": true,
  "disabled_at": null,
  "disabled_by": null
}
```

### Disable GitHub webhook processing

Disables incoming webhook processing for the pipeline and records who disabled it and when. This operation is idempotent. If webhook processing is already disabled, the endpoint returns the current state without changing it.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/organizations/{org.slug}/pipelines/{slug}/github-webhooks"
```

Required scope: `write_pipelines`

Required permission: **Full Access** to the pipeline

Success response: `200 OK`

```json
{
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/pipelines/my-pipeline/github-webhooks",
  "enabled": false,
  "disabled_at": "2024-01-15T09:30:00.000Z",
  "disabled_by": "Jane Doe"
}
```

## Provider settings properties

The [Create a YAML pipeline](#create-a-yaml-pipeline) and [Update pipeline](#update-a-pipeline) endpoints accept a `provider_settings` property, which allows you to configure how the pipeline is triggered based on source code provider events. Each pipeline provider's supported settings are below.

Properties available for all providers:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>filter_enabled</code></th>
    <td>Whether filter conditions are used for this pipeline.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>filter_condition</code></th>
    <td>The conditions under which this pipeline will trigger a build. See the <a href="/docs/pipelines/configure/conditionals">Using conditionals</a> guide for more information.
      <p class="Docs__api-param-eg"><em>Example:</em> <code>"build.pull_request.base_branch =~ /main/"</code></p>
    </td>
  </tr>
</tbody>
</table>

Bitbucket Cloud, Bitbucket Server, GitLab, GitLab Self-Managed, GitHub, GitHub Enterprise, Origin, and Code Storage all have optional `provider_settings`.

> 📘 Origin and Code Storage provider settings
> Origin provider settings require the pipeline to use a repository selected from a connected Origin installation. Code Storage provider settings require a Code Storage HTTPS repository URL. Connect the [Code Storage organization](/docs/pipelines/source-control/code-storage) to enable push builds, hosted-agent checkout, and Git notes delivery. The Code Storage integration is in public preview.

Properties available for Bitbucket Server:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>build_branches</code></th>
    <td>Whether to create builds when branches are pushed.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>build_pull_requests</code></th>
    <td>Whether to create builds for commits that are part of a Pull Request.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>build_tags</code></th>
    <td>Whether to create builds when tags are pushed.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
</tbody>
</table>

Properties available for Bitbucket Cloud, GitHub, and GitHub Enterprise:

<table class="responsive-table responsive-table--wrap-th-codeblocks">
<tbody>
  <tr>
    <th><code>build_branches</code></th>
    <td>Whether to create builds when branches are pushed.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>build_pull_requests</code></th>
    <td>Whether to create builds for commits that are part of a Pull Request.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>build_tags</code></th>
    <td>
      Whether to create builds when tags are pushed.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p></td>
  </tr>
  <tr>
    <th><code>ignore_default_branch_pull_requests</code></th>
    <td>Whether to skip creating a new build for a pull request if its source branch is the default branch.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>publish_commit_status</code></th>
    <td>
      Whether to update the status of commits in Bitbucket or GitHub.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>publish_commit_status_per_step</code></th>
    <td>Whether to create a separate status for each job in a build, allowing you to see the status of each job directly in Bitbucket or GitHub.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>pull_request_branch_filter_enabled</code></th>
    <td>Whether to limit the creation of builds to specific branches or patterns.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  <tr>
    <th><code>pull_request_branch_filter_configuration</code></th>
    <td>The branch filtering pattern. Only pull requests on branches matching this pattern will cause builds to be created.
      <p class="Docs__api-param-eg"><em>Example:</em> <code>"features/*"</code></p>
    </td>
  </tr>
  <tr>
    <th><code>skip_pull_request_builds_for_existing_commits</code></th>
    <td>Whether to skip creating a new build for a pull request if an existing build for the commit and branch already exists.
      <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
    </td>
  </tr>
  </tbody>
</table>

Properties available for GitLab and GitLab Self-Managed:

<table class="responsive-table responsive-table--wrap-th-codeblocks">
  <tbody>
    <tr>
      <th><code>build_branches</code></th>
      <td>Whether to create builds when branches are pushed.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_tags</code></th>
      <td>Whether to create builds when tags are pushed.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_requests</code></th>
      <td>Whether to create builds for merge requests.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_merge</code></th>
      <td>Whether to build the <a href="https://docs.gitlab.com/ci/pipelines/merged_results_pipelines/">merged results</a> commit instead of the head commit of the merge request source branch. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_base_branch_changed</code></th>
      <td>Whether to rebuild merge requests when the target branch is updated. Requires <code>build_pull_request_merge</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>publish_commit_status</code></th>
      <td>Whether to update the status of commits in GitLab.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
  </tbody>
</table>

Properties available for Origin:

<table class="responsive-table responsive-table--wrap-th-codeblocks">
  <tbody>
    <tr>
      <th><code>build_branches</code></th>
      <td>Whether to create builds when branches are pushed.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_requests</code></th>
      <td>Whether to create builds when pull requests are opened or updated.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_ready_for_review</code></th>
      <td>Whether to create a build when a draft pull request is marked ready for review. Respects <code>skip_pull_request_builds_for_existing_commits</code>. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_reopened</code></th>
      <td>Whether to create a build when a pull request is reopened, even if its commit and branch already built. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_base_branch_changed</code></th>
      <td>Whether to create a build when a pull request changes target branch, even if its commit and branch already built. Does not create a build when the target branch receives new commits. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_edited</code></th>
      <td>Whether to create a build when a pull request title, description, or target branch changes, even if its commit and branch already built. Either this setting or <code>build_pull_request_base_branch_changed</code> enables target-branch-change builds. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_labels_changed</code></th>
      <td>Whether to create builds when labels are added to or removed from a pull request. Respects <code>skip_pull_request_builds_for_existing_commits</code>. Requires <code>build_pull_requests</code> to be <code>true</code> and pull request labels support enabled for your Buildkite organization.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_review_submitted</code></th>
      <td>Whether to create a build of the reviewed commit when a submitted review approves, requests changes, or comments on a pull request. Works independently of <code>build_pull_requests</code> and ignores <code>skip_pull_request_builds_for_existing_commits</code>. Requires review access for the Origin installation. Review dismissals and reviews on closed or merged pull requests do not create builds.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>skip_pull_request_builds_for_existing_commits</code></th>
      <td>Whether to skip a pull request build when an earlier webhook build exists for the same commit and branch. Enabled reopen, edit, target-branch-change, and submitted-review events can rebuild the same commit regardless of this setting. Webhook retries and matching push and pull request head notifications do not create duplicate pull request builds.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>true</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_tags</code></th>
      <td>Whether to create builds when tags are pushed.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>cancel_deleted_branch_builds</code></th>
      <td>Whether to cancel a branch's active builds when the branch is deleted. Cancellation applies regardless of <code>build_branches</code> or any conditional filter. It does not cancel a build for a tag with the same name.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>publish_commit_status</code></th>
      <td>Whether to publish build results to Origin using the Checks API. The property name is retained for API compatibility.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
  </tbody>
</table>

Properties available for Code Storage:

<table class="responsive-table responsive-table--wrap-th-codeblocks">
  <tbody>
    <tr>
      <th><code>build_branches</code></th>
      <td>Whether to create builds when branches are pushed. Defaults to <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_tags</code></th>
      <td>Whether to create builds when tags are pushed. Defaults to <code>false</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>publish_git_notes</code></th>
      <td>Whether to publish build status to Code Storage as <a href="/docs/pipelines/source-control/code-storage#publish-build-status-as-git-notes">Git notes</a>. Defaults to <code>true</code>. Setting this to <code>false</code> stops future notes but does not remove existing notes.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
  </tbody>
</table>

Code Storage does not support `build_pull_requests` or `publish_commit_status`. It reports build status using Git notes. Code Storage triggers builds through an organization-level webhook, so there is no per-pipeline webhook URL.

Additional properties available for GitHub and GitHub Enterprise:

<table class="responsive-table responsive-table--wrap-th-codeblocks">
  <tbody>
    <tr>
      <th><code>build_pull_request_base_branch_changed</code></th>
      <td>Whether to create builds for pull requests when the base branch is changed.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_forks</code></th>
      <td>Whether to create builds for pull requests from third-party forks.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_labels_changed</code></th>
      <td>Whether to create builds for pull requests when labels are added or removed. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_ready_for_review</code></th>
      <td>Whether to create builds for pull requests that are ready for review. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_stacks</code></th>
      <td>Whether to create a build when a pull request is added to a stack. The initial <code>opened</code> event does not carry stack metadata and is processed as a normal pull request. Buildkite caches metadata from the later <code>stacked</code> event for subsequent builds, regardless of this setting. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code>. <em>Default:</em> <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_reopened</code></th>
      <td>Whether to create builds when a pull request is reopened. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_edited</code></th>
      <td>Whether to create builds when a pull request is edited (title, description, or base branch changed). Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_converted_to_draft</code></th>
      <td>Whether to create builds when a pull request is converted to draft. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_review_requested</code></th>
      <td>Whether to create builds when a review is requested on a pull request. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_check_run_completed</code></th>
      <td>Whether to create builds when a check run completes. The check runs from Buildkite Pipelines builds are automatically skipped to prevent loops.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_review_submitted</code></th>
      <td>Whether to create builds when a pull request review is submitted.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_review_dismissed</code></th>
      <td>Whether to create builds when a pull request review is dismissed.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_release_published</code></th>
      <td>Whether to create builds when a GitHub release is published.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_release_created</code></th>
      <td>Whether to create builds when a GitHub release is created.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_release_released</code></th>
      <td>Whether to create builds when a GitHub release is released.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_issue_comment_created</code></th>
      <td>Whether to create builds when a comment is posted on a pull request. Comments must match the configured command word (default: <code>/bk</code>) and come from a trusted author (owner, member, or collaborator).
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>issue_comment_command_word</code></th>
      <td>The single command word that a PR comment must match to trigger a build. Only used when <code>build_issue_comment_created</code> is <code>true</code>. Leading and trailing whitespace is trimmed. Values containing multiple words, such as <code>/bk review</code>, return <code>422 Unprocessable Entity</code> without creating or updating the pipeline. Use <code>null</code> or an empty string to clear the command word. Matching follows <code>issue_comment_match_mode</code>.
        <p class="Docs__api-param-eg"><em>Default:</em> <code>/bk</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_deployment_status_created</code></th>
      <td>Whether to create builds when a GitHub deployment status is created. Requires the <code>deployment</code> trigger mode. Deployment statuses posted by Buildkite are automatically skipped to prevent loops.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_review_comment_created</code></th>
      <td>Whether to create builds when an inline diff comment is posted on a pull request. Comments must match the configured review comment command word and come from a trusted author (owner, member, or collaborator).
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>review_comment_command_word</code></th>
      <td>The single command word that a PR review comment must match to trigger a build. Only used when <code>build_pull_request_review_comment_created</code> is <code>true</code>. Leading and trailing whitespace is trimmed. Values containing multiple words, such as <code>/bk review</code>, return <code>422 Unprocessable Entity</code> without creating or updating the pipeline. Use <code>null</code> or an empty string to clear the command word. Matching follows <code>review_comment_match_mode</code>.
        <p class="Docs__api-param-eg"><em>Default:</em> <code>/bk</code></p>
      </td>
    </tr>
    <tr>
      <th><code>review_comment_match_mode</code></th>
      <td>How the saved review comment command word is matched against the comment body. <code>exact</code> requires the entire whitespace-trimmed comment to equal the saved command word; <code>contains</code> matches if the saved command word appears anywhere in the comment. Both modes are case-insensitive.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>exact</code>, <code>contains</code>. <em>Default:</em> <code>exact</code></p>
      </td>
    </tr>
    <tr>
      <th><code>issue_comment_match_mode</code></th>
      <td>How the saved issue comment command word is matched against the comment body. <code>exact</code> requires the entire whitespace-trimmed comment to equal the saved command word; <code>contains</code> matches if the saved command word appears anywhere in the comment. Both modes are case-insensitive.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>exact</code>, <code>contains</code>. <em>Default:</em> <code>exact</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_dequeued</code></th>
      <td>Whether to create builds when a pull request is removed from a merge queue. Requires <code>build_pull_requests</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_create_event</code></th>
      <td>Whether to create builds when a branch or tag is created.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>cancel_deleted_branch_builds</code></th>
      <td>Whether to cancel running builds when a branch is deleted.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_merge_group_checks_requested</code></th>
      <td>Whether to create merge queue builds for merge queue enabled GitHub repository with required status checks.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>cancel_when_merge_group_destroyed</code></th>
      <td>Whether to cancel any running builds belonging to a removed merge group.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>use_merge_group_base_commit_for_git_diff_base</code></th>
      <td>When enabled, agents performing a git diff to determine steps to upload based on <a href="/docs/pipelines/configure/step-types/command-step#agent-applied-attributes"><code>if_changed</code></a> comparisons will use the base commit that points to the previous merge group rather than the base branch.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>prefix_pull_request_fork_branch_names</code></th>
      <td>Prefix branch names for third-party fork builds to ensure they don't trigger branch conditions. For example, the <code>main</code> branch from <code>some-user</code> will become <code>some-user:main</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>publish_blocked_as_pending</code></th>
      <td>The status to use for blocked builds. <code>Pending</code> can be used with <a href="https://help.github.com/en/articles/enabling-required-status-checks">required status checks</a> to prevent merging pull requests with blocked builds.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>separate_pull_request_statuses</code></th>
      <td>Whether to create a separate status for pull request builds, allowing you to require a passing pull request build in your <a href="https://help.github.com/en/articles/enabling-required-status-checks">required status checks</a> in GitHub.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_pull_request_merge_commits</code></th>
      <td>Whether builds for pull requests target the latest test merge commit ref (<code>refs/pull/:pr_number/merge</code>) instead of the latest commit on the pull request branch. Requires <code>build_pull_requests</code> to be <code>true</code>. When enabling this, we recommend disabling <code>build_branches</code> so that commit statuses accurately reflect the state of the pull request.
        <p><a href="/docs/pipelines/source-control/github#running-builds-on-pull-requests-building-the-test-merge-commit">Building the test merge commit</a> is currently in private preview.</p>
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>skip_builds_for_existing_commits</code></th>
      <td>Whether to skip creating a new build if a build for the same commit already exists, regardless of branch.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>skip_builds_for_closed_pull_requests</code></th>
      <td>Whether to skip creating a new build for a pull request when the pull request is closed or merged. Useful for ignoring late activity from automated housekeeping (such as label changes from bots) on closed pull requests.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>use_step_key_as_commit_status</code></th>
      <td>Whether to use a job's <code>key</code> attribute in the GitHub commit status context instead of its label. Requires <code>publish_commit_status</code> and <code>publish_commit_status_per_step</code> to be <code>true</code>.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>prevent_custom_statuses_from_using_buildkite_prefix</code></th>
      <td>Whether to prevent custom commit statuses configured using <a href="/docs/pipelines/source-control/github#customizing-commit-statuses"><code>notify:</code></a> from setting <code>context:</code> to a value that starts with <code>buildkite/</code>. When enabled, custom commit statuses must specify a <code>context:</code>. Effective enforcement also requires this feature to be enabled for your organization. When the feature is inactive, the setting is stored but not enforced.
        <p>This feature is currently in private preview. Contact <a href="mailto:support@buildkite.com">Buildkite support</a> to enable it for your organization.</p>
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>trigger_mode</code></th>
      <td>What type of event to trigger builds on.
        <ul>
          <li><code>code</code> creates builds when code is pushed to GitHub.</li>
          <li><code>deployment</code> creates builds when a deployment is created with the <a href="https://developer.github.com/v3/repos/deployments/">GitHub Deployments API</a>.</li>
          <li><code>fork</code> creates builds when the GitHub repository is forked.</li>
          <li><code>none</code> disables traditional GitHub build triggering. It doesn't disable <a href="/docs/apis/rest-api/pipeline-triggers#create-a-pipeline-trigger-create-a-github-actions-pipeline-trigger">GitHub Actions pipeline triggers</a>, which process their own deliveries.</li>
        </ul>
        <p class="Docs__api-param-eg"><em>Values:</em> <code>code</code>, <code>deployment</code>, <code>fork</code>, <code>none</code></p>
      </td>
    </tr>
  </tbody>
</table>

Read-only properties returned in responses for GitHub and GitHub Enterprise (ignored on create and update requests):

<table class="responsive-table responsive-table--wrap-th-codeblocks">
  <tbody>
    <tr>
      <th><code>commit_status_paused</code></th>
      <td><code>true</code> while Buildkite has paused commit status updates for this pipeline because every available GitHub App installation and connected GitHub OAuth account was rejected for repository access. Otherwise <code>false</code>. Always <code>false</code> for GitHub Enterprise pipelines. See <a href="/docs/pipelines/source-control/github#customizing-commit-statuses-pausing-and-recovering-commit-statuses-on-access-failures">pausing and recovering commit statuses on access failures</a> for details.
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>commit_status_error</code></th>
      <td>Present when commit status updates are paused or disabled for the pipeline. Contains the recorded error code or reason (for example, <code>access_denied</code>, <code>credentials_unavailable</code>, or <code>archived</code>).
      </td>
    </tr>
    <tr>
      <th><code>commit_status_error_at</code></th>
      <td>Present when <code>commit_status_error</code> is set. The ISO 8601 timestamp of when commit status updates were paused or disabled.
      </td>
    </tr>
  </tbody>
</table>

Additional properties available for GitHub:

<table class="responsive-table responsive-table--wrap-th-codeblocks">
  <tbody>
    <tr>
      <th><code>github_workflow_access_tokens_enabled</code></th>
      <td>Whether jobs can request GitHub access tokens bounded by workflow permissions. This setting is not supported for GitHub Enterprise Server pipelines.
        <p>Set this to <code>true</code> to enable workflow access tokens for the pipeline. See <a href="/docs/pipelines/migration/run-github-actions-workflows#supported-functionality-and-limitations-credentials-secrets-and-oidc">credentials, secrets, and OIDC</a> for requirements and limitations.</p>
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
    <tr>
      <th><code>build_issues</code></th>
      <td>Whether to create builds for GitHub issue activity, such as an issue being opened, edited, labeled, or closed. This setting is not supported for GitHub Enterprise Server pipelines.
        <p>Only available for GitHub.com pipelines that use the full-access <strong>GitHub</strong> App. Builds run the repository's default branch at the exact commit resolved when Buildkite Pipelines processes the webhook delivery. Public issue authors can trigger these builds without a trusted-author check. See <a href="/docs/pipelines/source-control/github#running-builds-on-additional-github-events-running-builds-on-issue-activity">running builds on issue activity</a> for details.</p>
        <p>This feature is currently in private preview. Contact <a href="mailto:support@buildkite.com">Buildkite support</a> to enable it for your organization.</p>
        <p class="Docs__api-param-eg"><em>Values:</em> <code>true</code>, <code>false</code></p>
      </td>
    </tr>
  </tbody>
</table>
