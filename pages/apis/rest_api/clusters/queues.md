# Queues

[Queues](/docs/agent/queues/managing) define discrete groups of agents within a [Buildkite cluster](/docs/pipelines/security/clusters). Pipelines in that cluster can target queues to run jobs on agents assigned to those queues.

## Queue data model

<table class="responsive-table">
  <tbody>
    <tr>
      <th><code>id</code></th>
      <td>ID of the queue</td>
    </tr>
    <tr>
      <th><code>graphql_id</code></th>
      <td><a href="/docs/apis/graphql-api#graphql-ids">GraphQL ID</a> of the queue</td>
    </tr>
    <tr>
      <th><code>key</code></th>
      <td>The queue key</td>
    </tr>
    <tr>
      <th><code>description</code></th>
      <td>Description of the queue</td>
    </tr>
    <tr>
      <th><code>url</code></th>
      <td>Canonical API URL of the queue</td>
    </tr>
    <tr>
      <th><code>web_url</code></th>
      <td>URL of the queue on Buildkite</td>
    </tr>
    <tr>
      <th><code>cluster_url</code></th>
      <td>API URL of the cluster the queue belongs to</td>
    </tr>
    <tr>
      <th><code>dispatch_paused</code></th>
      <td>Indicates whether the queue has paused dispatching jobs to associated agents</td>
    </tr>
    <tr>
      <th><code>dispatch_paused_by</code></th>
      <td>User who paused the queue</td>
    </tr>
    <tr>
      <th><code>dispatch_paused_at</code></th>
      <td>When the queue was paused</td>
    </tr>
    <tr>
      <th><code>dispatch_paused_note</code></th>
      <td>The note left when the queue was paused</td>
    </tr>
    <tr>
      <th><code>hosted_agents.platform_settings.linux.agent_image_ref</code></th>
      <td>The custom image URL configured for the queue's hosted agents, or <code>null</code> when the queue uses its default image. Only present on Linux-based Buildkite hosted queues. To set this URL, <a href="#update-a-queue">update the queue</a>.</td>
    </tr>
    <tr>
      <th><code>use_github_app_token</code></th>
      <td>Whether jobs on this self-hosted queue use short-lived, read-only GitHub App tokens for checkout. Defaults to <code>false</code>. See <a href="/docs/agent/self-hosted/code-access#using-a-buildkite-issued-github-app-token">GitHub App token checkout</a> for connection requirements and credential behavior.</td>
    </tr>
    <tr>
      <th><code>created_at</code></th>
      <td>When the queue was created</td>
    </tr>
    <tr>
      <th><code>created_by</code></th>
      <td>User who created the queue</td>
    </tr>
  </tbody>
</table>

## List queues

Returns a [paginated list](<%= paginated_resource_docs_url %>) of a cluster's queues.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues"
```

```json
[
  {
    "id": "01885682-55a7-44f5-84f3-0402fb452e66",
    "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
    "key": "default",
    "description": "The default queue for this cluster",
    "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
    "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
    "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf",
    "retry_agent_affinity": "prefer-warmest",
    "dispatch_paused": false,
    "dispatch_paused_by": null,
    "dispatch_paused_at": null,
    "dispatch_paused_note": null,
    "created_at": "2023-05-03T04:17:55.867Z",
    "created_by": {
      "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
      "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
      "name": "Sam Kim",
      "email": "sam@example.com",
      "avatar_url": "https://www.gravatar.com/avatar/example",
      "created_at": "2023-05-03T04:17:43.118Z"
    }
  }
]
```

Required scope: `read_clusters`

Success response: `200 OK`

## List queue recommendations

Returns missing hosted queue presets allowed by your organization's current plan and policy. The response is a bounded array of queue creation objects, not a paginated list of existing queues. Existing queue keys are excluded, and this request does not create or change any queues.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/recommendations"
```

Example response:

```json
[
  {
    "key": "linux-arm64-medium",
    "hostedAgents": {
      "instanceShape": "linux_arm64_4x16"
    }
  },
  {
    "key": "windows-medium",
    "hostedAgents": {
      "instanceShape": "windows_amd64_4x16"
    }
  }
]
```

Each object includes `key` and `hostedAgents.instanceShape`. Presets pinned to a macOS version also include `hostedAgents.macosVersion`. An empty array means there are no missing eligible presets.

To create a recommended queue, send its object unchanged as the request body to [Create a Buildkite hosted queue](#create-a-buildkite-hosted-queue). Send a separate `POST` request for each queue you choose, using a token with the `write_clusters` scope. Do not submit the array as a bulk creation request. Creating these queues leaves existing queues and the cluster's default queue unchanged.

Required scope: `read_clusters`

Required permission: `manage_cluster` on the cluster. The token's user must be a cluster maintainer or Buildkite organization administrator.

Success response: `200 OK`

## Get a queue

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/{queue.id}"
```

```json
{
  "id": "01885682-55a7-44f5-84f3-0402fb452e66",
  "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
  "key": "default",
  "description": "The default queue for this cluster",
  "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf",
  "retry_agent_affinity": "prefer-warmest",
  "dispatch_paused": false,
  "dispatch_paused_by": null,
  "dispatch_paused_at": null,
  "dispatch_paused_note": null,
  "created_at": "2023-05-03T04:17:55.867Z",
  "created_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  }
}
```

Required scope: `read_clusters`

Success response: `200 OK`

## Get queue metrics

Returns the latest minute of [queue metrics](/docs/pipelines/insights/queue-metrics) for one queue. Use the cluster and queue UUIDs in the request URL.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/{queue.id}/metrics"
```

Example response:

```json
{
  "timestamp": "2024-06-10T18:00:00Z",
  "connected_agents_count": 5,
  "running_jobs_count": 3,
  "waiting_jobs_count": 2,
  "wait_time_sec": {
    "min": 1.0,
    "p50": 5.0,
    "p95": 15.0,
    "max": 30.0
  },
  "jobs_passed_count": 10,
  "jobs_failed_count": 2
}
```

The `timestamp` identifies the one-minute interval in UTC. The `wait_time_sec` object reports the minimum, median (`p50`), 95th percentile (`p95`), and maximum job wait times in seconds. The API returns zero for each missing count or wait time.

Required scope: `write_clusters`. The `read_clusters` scope alone is insufficient for this `GET` request.

Required permission: `manage_cluster` on the cluster. The token's user must be a cluster maintainer or Buildkite organization administrator.

Success response: `200 OK`

Error response: `404 Not Found` if your organization hasn't [enabled advanced queue metrics](/docs/apis/rest-api/organizations/pipeline-settings#enable-advanced-queue-metrics).

## Create a self-hosted queue

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues" \
  -H "Content-Type: application/json" \
  -d '{ "key": "default", "description": "The default queue for this cluster" }'
```

```json
{
  "id": "01885682-55a7-44f5-84f3-0402fb452e66",
  "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
  "key": "default",
  "description": "The default queue for this cluster",
  "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf",
  "retry_agent_affinity": "prefer-warmest",
  "dispatch_paused": false,
  "dispatch_paused_by": null,
  "dispatch_paused_at": null,
  "dispatch_paused_note": null,
  "created_at": "2023-05-03T04:17:55.867Z",
  "created_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  }
}
```

Required [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>key</code></th>
    <td>Key for the queue.<br><em>Example:</em> <code>"default"</code></td>
  </tr>
</tbody>
</table>

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>description</code></th>
    <td>Description for the queue.<br/>
    <em>Example:</em> <code>"The default queue for this cluster"</code>
  <tr>
    <th><code>retry_agent_affinity</code></th>
    <td>When a job is retried, this setting controls how agents are selected for these retries. This value must be either <code>prefer-warmest</code> (default), which prefers retries on agents that have recently finished jobs, or <code>prefer-different</code>, which prefers retries on different agents, if they're available.<br/>
    If this property is omitted, then the value <code>prefer-warmest</code> is used.<br/>
    <em>Example:</em> <code>"prefer-different"</code>
    </td>
  </tr>
  <tr>
    <th><code>use_github_app_token</code></th>
    <td>Set to <code>true</code> to enable short-lived, read-only GitHub App tokens for checkout. Requires a GitHub or GitHub Enterprise Server App connection with code access. Defaults to <code>false</code>. Applies only to self-hosted queues. See <a href="/docs/agent/self-hosted/code-access#using-a-buildkite-issued-github-app-token">GitHub App token checkout</a>.</td>
  </tr>
</tbody>
</table>

Required scope: `write_clusters`

Success response: `201 Created`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Validation failed: Reason for failure" }</code></td>
  </tr>
</tbody>
</table>

## Create a Buildkite hosted queue

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues" \
  -H "Content-Type: application/json" \
  -d '{ "key": "default", "description": "Queue of hosted Buildkite agents", "hostedAgents": { "instanceShape": "LINUX_AMD64_2X4" } }'
```

```json
{
  "id": "01885682-55a7-44f5-84f3-0402fb452e66",
  "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
  "key": "default",
  "description": "Queue of hosted Buildkite agents",
  "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf",
  "dispatch_paused": false,
  "dispatch_paused_by": null,
  "dispatch_paused_at": null,
  "dispatch_paused_note": null,
  "created_at": "2023-05-03T04:17:55.867Z",
  "created_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  },
  "hosted": true,
  "hosted_agents": {
    "instance_shape": {
      "machine_type": "linux",
      "architecture": "amd64",
      "cpu": 2,
      "memory": 4,
      "name": "LINUX_AMD64_2X4"
    },
    "platform_settings": {
      "linux": {
        "agent_image_ref": null
      }
    }
  }
}
```

Required [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>key</code></th>
    <td>Key for the queue.<br><em>Example:</em> <code>"default"</code></td>
  </tr>
</tbody>
</table>

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>description</code></th>
    <td>Description for the queue.<br><em>Example:</em> <code>"The default queue for this cluster"</code></td>
  <tr>
    <th><code>hostedAgents</code></th>
    <td>Configures this queue to use <a href="/docs/agent/buildkite-hosted">Buildkite hosted agents</a>, along with its <em>instance shape</em>. This makes the queue a <a href="/docs/agent/queues/managing#create-a-buildkite-hosted-queue">Buildkite hosted queue</a>.
    <br>
    <em>Example:</em>
    <br/>
    <code>
      { "instanceShape": "LINUX_AMD64_2X4" }
    </code>
    <br/>
    <code>instanceShape</code> (required when <code>hostedAgents</code> is specified): Describes the machine type, architecture, CPU, and RAM to provision for Buildkite hosted agent instances running jobs in this queue.
    <br/>
    Learn more about the instance shapes available for <a href="#instance-shape-values-for-linux">Linux</a>, <a href="#instance-shape-values-for-macos">macOS</a>, and <a href="#instance-shape-values-for-windows">Windows</a> hosted agents. Windows hosted queues require a Trial, Pro, or Enterprise plan.
    <br/>
    You cannot set a custom image URL when you create a queue. Buildkite ignores any <code>agentImageRef</code> you submit in this call and creates the queue with the default agent image. To use a custom image URL, <a href="#update-a-queue">update the queue</a> after creating it.
    </td>
  </tr>
</tbody>
</table>

Required scope: `write_clusters`

Success response: `201 Created`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Validation failed: Reason for failure" }</code></td>
  </tr>
</tbody>
</table>

## Update a queue

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X PUT "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/{id}" \
  -H "Content-Type: application/json" \
  -d '{ "description": "The default queue for this cluster" }'
```

```json
{
  "id": "01885682-55a7-44f5-84f3-0402fb452e66",
  "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
  "key": "default",
  "description": "The default queue for this cluster",
  "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf",
  "dispatch_paused": false,
  "dispatch_paused_by": null,
  "dispatch_paused_at": null,
  "dispatch_paused_note": null,
  "created_at": "2023-05-03T04:17:55.867Z",
  "created_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  }
}
```

[Request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>description</code></th>
    <td>Description for the queue.<br><em>Example:</em> <code>"The default queue for this cluster"</code></td>
  <tr>
    <th><code>retry_agent_affinity</code></th>
    <td>Controls how agents are selected for retries. Must be one of <code>prefer-warmest</code> or <code>prefer-different</code>.<br><em>Example:</em> <code>"prefer-warmest"</code></td>
  </tr>
  <tr>
    <th><code>use_github_app_token</code></th>
    <td>Set to <code>true</code> to enable short-lived, read-only GitHub App tokens for checkout, or <code>false</code> to disable them. Requires a GitHub or GitHub Enterprise Server App connection with code access. Applies only to self-hosted queues. Omitting this property leaves the setting unchanged; <code>null</code> is not accepted. See <a href="/docs/agent/self-hosted/code-access#using-a-buildkite-issued-github-app-token">GitHub App token checkout</a> for migration considerations.</td>
  </tr>
  <tr>
    <th><code>hostedAgents</code></th>
    <td>Updates the <em>instance shape</em> for an existing <a href="/docs/agent/queues/managing#create-a-buildkite-hosted-queue">Buildkite hosted queue</a>, which in turn manages <a href="/docs/agent/buildkite-hosted">Buildkite hosted agents</a>.
    <br>
    <em>Example:</em>
    <br/>
    <code>
      { "instanceShape": "LINUX_AMD64_2X4" }
    </code>
    <br/>
    <code>instanceShape</code> (required when <code>hostedAgents</code> is specified): Describes the machine type, architecture, CPU, and RAM to provision for Buildkite hosted agent instances running jobs in this queue.
    <br/>
    It is only possible to change the <em>size</em> of the current instance shape assigned to this queue. It is not possible to change the current instance shape's machine type (for example, from macOS to Linux), or for a Linux machine, its architecture (from AMD64 to ARM64, or vice versa).<br/>
    Learn more about the instance shapes available for <a href="#instance-shape-values-for-linux">Linux</a>, <a href="#instance-shape-values-for-macos">macOS</a>, and <a href="#instance-shape-values-for-windows">Windows</a> Buildkite hosted agents.
    <br/><br/>
    <code>agentImageRef</code> (optional): A URL for a <a href="/docs/agent/buildkite-hosted/linux/custom-agent-images">custom agent image</a> to use for agents in this queue. The image must be publicly available or pushed to the <a href="/docs/agent/buildkite-hosted/internal-container-registry">internal container registry</a>.
    <br/>
    To use an image that Buildkite builds for you, pass the <code>image_ref</code> value of an <a href="/docs/apis/rest-api/clusters/agent-images">agent image</a>. The value you set is returned as <code>hosted_agents.platform_settings.linux.agent_image_ref</code>.
    <br/>
    This property applies to Linux-based Buildkite hosted queues only. Changing it on a macOS queue fails with <code>{ "message": "Validation failed: Agent image ref cannot be configured for hosted mac queues" }</code>.
    <br/>
    Also be aware that this property must be specified with <code>instanceShape</code>, even if you are not changing the instance shape. In such circumstances, specify <code>instanceShape</code>'s current value, since the queue takes whichever shape you submit. Omitting <code>instanceShape</code> fails with <code>{ "message": "Validation failed: Instance shape cannot be changed to " }</code>, which ends without naming a shape.
    <br/>
    <em>Example:</em>
    <br/>
    <code>{ "instanceShape": "LINUX_AMD64_2X4", "agentImageRef": "my-custom-image:latest" }</code>
    </td>
  </tr>
</tbody>
</table>

Required scope: `write_clusters`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Validation failed: Reason for failure" }</code></td>
  </tr>
</tbody>
</table>

## Delete a queue

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/{id}"
```

Required scope: `write_clusters`

Success response: `204 No Content`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Reason the queue couldn't be deleted" }</code></td>
  </tr>
</tbody>
</table>

## Pause a queue

[Pause a queue](/docs/agent/queues/managing#pause-and-resume-a-queue) to prevent jobs from being dispatched to agents associated with the queue.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/{id}/pause_dispatch" \
  -H "Content-Type: application/json" \
  -d '{ "dispatch_paused_note": "Paused while we investigate a security issue" }'
```

```json
{
  "id": "01885682-55a7-44f5-84f3-0402fb452e66",
  "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
  "key": "default",
  "description": "The default queue for this cluster",
  "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/01885682-55a7-44f5-84f3-0402fb452e66",
  "dispatch_paused": true,
  "dispatch_paused_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  },
  "dispatch_paused_at": "2023-05-03T04:19:43.118Z",
  "dispatch_paused_note": "Paused while we investigate a security issue",
  "created_at": "2023-05-03T04:17:55.867Z",
  "created_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  }
}
```

Optional [request body properties](/docs/api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>note</code></th>
    <td>Note explaining why the queue is paused. The note will display on the queue page and any affected builds.
    <br><em>Example:</em> <code>"Paused while we investigate a security issue"</code></td>
  </tr>
</tbody>
</table>

Required scope: `write_clusters`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Cluster queue is already paused" }</code></td>
  </tr>
</tbody>
</table>

## Resume a paused queue

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/clusters/{cluster.id}/queues/{id}/resume_dispatch" \
  -H "Content-Type: application/json"
```

```json
{
  "id": "01885682-55a7-44f5-84f3-0402fb452e66",
  "graphql_id": "Q2x1c3Rlci0tLTQyZjFhN2RhLTgxMmQtNDQzMC05M2Q4LTFjYzdjMzNhNmJjZg==",
  "key": "default",
  "description": "The default queue for this cluster",
  "url": "http://api.buildkite.com/v2/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "web_url": "http://buildkite.com/organizations/test/clusters/42f1a7da-812d-4430-93d8-1cc7c33a6bcf/queues/01885682-55a7-44f5-84f3-0402fb452e66",
  "cluster_url": "http://api.buildkite.com/v2/organizations/test/clusters/01885682-55a7-44f5-84f3-0402fb452e66",
  "dispatch_paused": false,
  "dispatch_paused_by": null,
  "dispatch_paused_at": null,
  "dispatch_paused_note": null,
  "created_at": "2023-05-03T04:17:55.867Z",
  "created_by": {
    "id": "0187dfd4-92cf-4b01-907b-1146c8525dde",
    "graphql_id": "VXNlci0tLTAxODdkZmQ0LTkyY2YtNGIwMS05MDdiLTExNDZjODUyNWRkZQ==",
    "name": "Sam Kim",
    "email": "sam@example.com",
    "avatar_url": "https://www.gravatar.com/avatar/example",
    "created_at": "2023-05-03T04:17:43.118Z"
  }
}
```

Required scope: `write_clusters`

Success response: `200 OK`

Error responses:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>422 Unprocessable Entity</code></th>
    <td><code>{ "message": "Cluster queue is not paused" }</code></td>
  </tr>
</tbody>
</table>

## Instance shape values for Linux

Specify the appropriate **Instance shape** for the `instanceShape` value in your REST API call.

<%= render_markdown partial: 'shared/buildkite_hosted_agents/instance_shape_table_linux' %>

## Instance shape values for macOS

Specify the appropriate **Instance shape** for the `instanceShape` value in your REST API call.

<%= render_markdown partial: 'shared/buildkite_hosted_agents/instance_shape_table_mac' %>

## Instance shape values for Windows

Specify the appropriate **Instance shape** for the `instanceShape` value in your REST API call. Windows hosted queues require a Trial, Pro, or Enterprise plan.

<%= render_markdown partial: 'shared/buildkite_hosted_agents/instance_shape_table_windows' %>
