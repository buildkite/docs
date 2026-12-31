# MCP tools overview

_MCP tools_ form the fundamental components of an _MCP server_, and provide the mechanisms through which AI tools and agents can access a system's APIs, through its MCP server.

Learn more about MCP tools in the [Core Server Features](https://modelcontextprotocol.io/docs/learn/server-concepts#core-server-features) and [Tools](https://modelcontextprotocol.io/docs/learn/server-concepts#tools) sections of the [Understanding MCP servers](https://modelcontextprotocol.io/docs/learn/server-concepts) page in the [Model Context Protocol](https://modelcontextprotocol.io/docs/getting-started/intro) docs.

## Caching tool definitions

Disable `tools/list` caching in your MCP client or gateway if you can. If you need to cache tool definitions, refresh them at least every 30 seconds while the connection is in use. This is a recommended maximum cache age, not a server-enforced setting. The Buildkite MCP server serves tool definitions from memory. Refreshing them frequently adds little load and does not require calls to the Buildkite REST API.

The [remote MCP server](/docs/apis/mcp-server#types-of-mcp-servers-remote-mcp-server) updates automatically and cannot be pinned to a version. If a deployment makes a tool argument required, an AI agent using an older definition can omit that argument and keep failing. Retrying with the same definition does not resolve the mismatch. If you need a fixed tool version, [run a pinned local MCP server](/docs/apis/mcp-server#types-of-mcp-servers).

Configure each layer that stores tool definitions, including any gateway catalog and downstream client cache:

- Limit the age of definitions from the upstream server to 30 seconds across all layers. A client that caches a nearly expired gateway response for another 30 seconds can serve stale definitions for longer. If the client cannot account for the upstream age, disable caching at one layer.
- Keep definitions separate for each upstream endpoint, toolset selection, read-only setting, and identity or access policy that changes the visible tools. Do not reuse an unrestricted catalog for a restricted connection.
- Refresh definitions after reconnecting or changing routing or access settings. Where supported, handle `notifications/tools/list_changed` by fetching the updated list and making it available to connected clients. Do not rely on notifications alone to detect deployments.
- If a tool disappears or a call fails because its arguments no longer match the schema, invalidate the cached definitions and fetch `tools/list` again before asking the agent to construct a new call. Do not automatically replay write calls.

If tools still appear stale after refreshing the gateway, refresh or reconnect the downstream MCP client so the AI agent receives the current definitions. This cache policy applies to tool definitions, not tool results or authentication tokens, which need separate policies.

## Tool annotations and access control

The Buildkite MCP server labels each tool with the standard [MCP tool annotations](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations). AI clients and MCP gateways can use these labels to decide which calls to allow or send for approval:

- `readOnlyHint`: `true` means the tool only reads data and never changes anything in Buildkite. Read-only mode includes only these tools. If `readOnlyHint` is `false` or not set, the tool can make changes.
- `destructiveHint`: Applies only to tools that can make changes. `true` means the tool can change something that already exists, such as cancelling a build. `false` means the tool creates something new, such as a build or a pipeline.

For example, `create_build` has `destructiveHint: false` but still starts a build and executes pipeline commands. `retry_job` and `unblock_job` have `destructiveHint: true`. Do not use `destructiveHint: false` as an allowlist for read-only access.

The following table lists the write tools in the [open-source MCP server](https://github.com/buildkite/buildkite-mcp-server).

Tools | `destructiveHint`
--- | ---
`create_build`, `create_pipeline`, `create_pipeline_schedule`, `create_cluster`, `create_cluster_queue`, `create_cluster_secret`, `create_cluster_token`, `create_cache_registry` | `false`
`cancel_build`, `cancel_job`, `rebuild_build`, `retry_job`, `retry_failed_jobs`, `unblock_job`, `update_pipeline`, `enable_pipeline_github_webhook_processing`, `disable_pipeline_github_webhook_processing`, `update_pipeline_schedule`, `update_cluster`, `update_cluster_queue`, `update_cluster_secret`, `update_cluster_token`, `pause_cluster_queue_dispatch`, `resume_cluster_queue_dispatch`, `create_annotation`, `update_cache_registry`, `set_default_cache_registry`, `delete_cache_registry` | `true`
{: class="two-column"}

All other tools on this page are read-only and set `readOnlyHint: true`. Each tool lists its required API token scopes below.

Annotations are hints. They don't grant permissions or enforce anything. Check the `tools/list` response from your server version, and test how your gateway handles read-only calls, write calls, and tools with no annotations. Do not assume that a gateway requires approval for a tool marked destructive.

Use [read-only MCP access](/docs/apis/mcp-server#read-only-remote-mcp-server) and least-privilege [API token scopes](/docs/apis/managing-api-tokens#token-scopes) to restrict access. These restrictions do not constrain an AI agent's other credentials or tools. See [Read-only access boundaries](/docs/apis/mcp-server/remote/configuring-ai-tools#read-only-access-boundaries).

## Available MCP tools

The Buildkite MCP server exposes the following categories of MCP tools.

The names of these tools (for example, `list_pipelines`) typically do not need to be used in direct prompts to AI tools or agents. However, each MCP tool name is designed to be understandable, so that it can be used directly in a prompt when you want your AI tool or agent to explicitly use that MCP tool to query the Buildkite platform.

As part of configuring your AI tool or agent with the [remote or local Buildkite MCP server](/docs/apis/mcp-server#types-of-mcp-servers), you can restrict its access to specific categories of tools using [toolsets](/docs/apis/mcp-server/tools/toolsets).

Buildkite recommends [configuring your project's `AGENTS.md` file with a hint](#the-agents-dot-md-file) to help guide your AI tool or agent to use the Buildkite MCP server and its tools with your project.

> 📘
> While the Buildkite MCP server makes calls to the Buildkite REST API, in some cases only a subset of the resulting fields are returned in the response to your AI tool or agent. This reduces noise for your AI tool or agent and reduces costs associated with text tokenization of the response (also known as token usage).

### User, authentication and Buildkite organization

These MCP tools are associated with [authentication](/docs/apis#authentication) and relate to querying details about the access token's user and Buildkite organization they belong to.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "access_token",
        "description": "Uses the [Get the current token](/docs/apis/rest-api/access-token#get-the-current-token) REST API endpoint to retrieve information about the current API access token, including its scopes and UUID."
      },
      {
        "tool": "current_user",
        "description": "Uses the [Get the current user](/docs/apis/rest-api/user#get-the-current-user) REST API endpoint to retrieve details about the user account that owns the API token, including name, email, avatar, and account creation date.",
        "scope": "read_user"
      },
      {
        "tool": "user_token_organization",
        "description": "Uses the [Get an organization](/docs/apis/rest-api/organizations#get-an-organization) REST API endpoint to retrieve details about the Buildkite organization associated with the user token used for this request.",
        "scope": "read_organizations"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Buildkite clusters

These MCP tools manage [clusters](/docs/pipelines/security/clusters/manage), [queues](/docs/agent/queues/managing), and [agent tokens](/docs/apis/rest-api/clusters/agent-tokens). Learn more about clusters in [Clusters overview](/docs/pipelines/security/clusters).

> 📘 Agent token availability
> Only the [local MCP server](/docs/apis/mcp-server/local/installing) provides the four agent token tools. Only `create_cluster_token` returns the token value.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_clusters",
        "description": "Uses the [List clusters](/docs/apis/rest-api/clusters#clusters-list-clusters) REST API endpoint to list all clusters in an organization with their names, descriptions, default queues, and creation details.",
        "scope": "read_clusters"
      },
      {
        "tool": "get_cluster",
        "description": "Uses the [Get a cluster](/docs/apis/rest-api/clusters#clusters-get-a-cluster) REST API endpoint to retrieve detailed information about a specific cluster including its name, description, default queue, and configuration.",
        "scope": "read_clusters"
      },
      {
        "tool": "create_cluster",
        "description": "Uses the [Create a cluster](/docs/apis/rest-api/clusters#clusters-create-a-cluster) REST API endpoint to create a new cluster in an organization.",
        "scope": "write_clusters"
      },
      {
        "tool": "update_cluster",
        "description": "Uses the [Update a cluster](/docs/apis/rest-api/clusters#clusters-update-a-cluster) REST API endpoint to update an existing cluster's name, description, emoji, color, or default queue.",
        "scope": "write_clusters"
      },
      {
        "tool": "list_cluster_tokens",
        "description": "Lists agent tokens in a cluster, including their permissions and queue access.",
        "scope": "read_clusters"
      },
      {
        "tool": "get_cluster_token",
        "description": "Gets an agent token's metadata, permissions, and queue access.",
        "scope": "read_clusters"
      },
      {
        "tool": "create_cluster_token",
        "description": "Creates an agent token. You can set an expiration date, permissions, IP restrictions, and queue access.",
        "scope": "write_clusters"
      },
      {
        "tool": "update_cluster_token",
        "description": "Updates an agent token's metadata, permissions, IP restrictions, or queue access. You can't change the expiration date.",
        "scope": "write_clusters"
      },
      {
        "tool": "list_cluster_queues",
        "description": "Uses the [List queues](/docs/apis/rest-api/clusters/queues#list-queues) REST API endpoint to list all queues in a cluster with their keys, descriptions, dispatch status, and agent configuration.",
        "scope": "read_clusters"
      },
      {
        "tool": "get_cluster_queue",
        "description": "Uses the [Get a queue](/docs/apis/rest-api/clusters/queues#get-a-queue) REST API endpoint to retrieve detailed information about a specific queue including its key, description, dispatch status, and hosted agent configuration.",
        "scope": "read_clusters"
      },
      {
        "tool": "create_cluster_queue",
        "description": "Uses the [Create a self-hosted queue](/docs/apis/rest-api/clusters/queues#create-a-self-hosted-queue) REST API endpoint to create a new queue in a cluster.",
        "scope": "write_clusters"
      },
      {
        "tool": "update_cluster_queue",
        "description": "Uses the [Update a queue](/docs/apis/rest-api/clusters/queues#update-a-queue) REST API endpoint to update an existing queue's description or retry agent affinity.",
        "scope": "write_clusters"
      },
      {
        "tool": "pause_cluster_queue_dispatch",
        "description": "Uses the [Pause a queue](/docs/apis/rest-api/clusters/queues#pause-a-queue) REST API endpoint to pause dispatch on a queue, preventing new jobs from being dispatched to agents.",
        "scope": "write_clusters"
      },
      {
        "tool": "resume_cluster_queue_dispatch",
        "description": "Uses the [Resume a paused queue](/docs/apis/rest-api/clusters/queues#resume-a-paused-queue) REST API endpoint to resume dispatch on a paused queue, allowing jobs to be dispatched to agents again.",
        "scope": "write_clusters"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Cluster secrets

These MCP tools list, retrieve, create, and update [Buildkite secrets](/docs/pipelines/security/secrets/buildkite-secrets) within a cluster. Secret values are write-only and are never returned by the Buildkite API or MCP server.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_cluster_secrets",
        "description": "Uses the [List secrets](/docs/apis/rest-api/clusters/secrets#list-secrets) REST API endpoint to list a cluster's secrets and their details.",
        "scope": "read_secrets_details"
      },
      {
        "tool": "get_cluster_secret",
        "description": "Uses the [Get a secret](/docs/apis/rest-api/clusters/secrets#get-a-secret) REST API endpoint to retrieve details about a specific secret.",
        "scope": "read_secrets_details"
      },
      {
        "tool": "create_cluster_secret",
        "description": "Uses the [Create a secret](/docs/apis/rest-api/clusters/secrets#create-a-secret) REST API endpoint to create a secret with an optional description and access policy.",
        "scope": "write_secrets"
      },
      {
        "tool": "update_cluster_secret",
        "description": "Updates a cluster secret's access policy without changing its key, value, or description.",
        "scope": "write_secrets"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Cache registries

These MCP tools are used to list, retrieve, create, update, and delete a cluster's [cache registries](/docs/pipelines/configure/cache#manage-cache-registries), and to set a cluster's default cache registry. Registries are identified by UUID. Registry slugs aren't accepted. Each tool requires permission to manage the cluster.

> 📘 Available from the next MCP server release
> These tools aren't in Buildkite MCP server v1.24.0 or earlier. If you run the [local MCP server](/docs/apis/mcp-server/local/installing) from a release binary or Docker image, update it to the next release to use them.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_cache_registries",
        "description": "Uses the [List cache registries](/docs/apis/rest-api/clusters/cache-registries#list-cache-registries) REST API endpoint to list a cluster's cache registries, ordered by slug, with cursor pagination links.",
        "scope": "read_clusters"
      },
      {
        "tool": "get_cache_registry",
        "description": "Uses the [Get a cache registry](/docs/apis/rest-api/clusters/cache-registries#get-a-cache-registry) REST API endpoint to retrieve a cache registry, including its policy and whether it's the cluster's default.",
        "scope": "read_clusters"
      },
      {
        "tool": "create_cache_registry",
        "description": "Uses the [Create a cache registry](/docs/apis/rest-api/clusters/cache-registries#create-a-cache-registry) REST API endpoint to create a cache registry in a cluster, with optional metadata and policy.",
        "scope": "write_clusters"
      },
      {
        "tool": "update_cache_registry",
        "description": "Uses the [Update a cache registry](/docs/apis/rest-api/clusters/cache-registries#update-a-cache-registry) REST API endpoint to update a cache registry's name, description, emoji, color, or policy.",
        "scope": "write_clusters"
      },
      {
        "tool": "set_default_cache_registry",
        "description": "Uses the [Update a cluster](/docs/apis/rest-api/clusters#clusters-update-a-cluster) REST API endpoint to set another cache registry in the same cluster as the cluster's default. A cluster always has a default cache registry, so this tool can't clear it.",
        "scope": "write_clusters"
      },
      {
        "tool": "delete_cache_registry",
        "description": "Uses the [Delete a cache registry](/docs/apis/rest-api/clusters/cache-registries#delete-a-cache-registry) REST API endpoint to delete a cache registry and its cache metadata. A cluster's default cache registry can't be deleted.",
        "scope": "write_clusters"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Agents

These MCP tools are used to inspect [Buildkite agents](/docs/apis/rest-api/agents) in your Buildkite organization.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_agents",
        "description": "Uses the [List agents](/docs/apis/rest-api/agents#list-agents) REST API endpoint to list agents in an organization with their connection state, host details, version, current job, and pause status.",
        "scope": "read_agents"
      },
      {
        "tool": "get_agent",
        "description": "Uses the [Get an agent](/docs/apis/rest-api/agents#get-an-agent) REST API endpoint to retrieve details about a specific agent including its connection state, host details, current job, metadata, and pause status.",
        "scope": "read_agents"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Pipelines

These MCP tools are used to retrieve details about existing [pipelines](/docs/apis/rest-api/pipelines) in [your Buildkite organization](/docs/apis/rest-api/organizations), create new pipelines, update existing pipelines, and manage [pipeline schedules](/docs/apis/rest-api/pipeline-schedules).

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_pipelines",
        "description": "Uses the [List pipelines](/docs/apis/rest-api/pipelines#list-pipelines) REST API endpoint to list all pipelines in an organization with their basic details, build counts, and current status.",
        "scope": "read_pipelines"
      },
      {
        "tool": "get_pipeline",
        "description": "Uses the [Get a pipeline](/docs/apis/rest-api/pipelines#get-a-pipeline) REST API endpoint to retrieve detailed information about a specific pipeline including its configuration, steps, environment variables, and build statistics.",
        "scope": "read_pipelines"
      },
      {
        "tool": "create_pipeline",
        "description": "Uses the [Create a YAML pipeline](/docs/apis/rest-api/pipelines#create-a-yaml-pipeline) REST API endpoint to create a pipeline from YAML or an approved template. Supports branch configuration and GitHub provider settings.",
        "scope": "write_pipelines"
      },
      {
        "tool": "update_pipeline",
        "description": "Uses the [Update a pipeline](/docs/apis/rest-api/pipelines#update-a-pipeline) REST API endpoint to replace a pipeline's YAML configuration or assign or remove an approved template. You can also update branch filters, GitHub provider settings, repository details, and metadata.",
        "scope": "write_pipelines"
      },
      {
        "tool": "get_pipeline_github_webhook_processing",
        "description": "Uses the [Get GitHub webhook processing state](/docs/apis/rest-api/pipelines#github-webhook-processing-get-github-webhook-processing-state) REST API endpoint to check whether a pipeline processes native GitHub webhooks. These three webhook tools require **Full Access** to a GitHub or GitHub Enterprise pipeline and enrollment in expanded webhook triggers.",
        "scope": "read_pipelines"
      },
      {
        "tool": "enable_pipeline_github_webhook_processing",
        "description": "Uses the [Enable GitHub webhook processing](/docs/apis/rest-api/pipelines#github-webhook-processing-enable-github-webhook-processing) REST API endpoint to resume processing native GitHub webhooks for a pipeline.",
        "scope": "write_pipelines"
      },
      {
        "tool": "disable_pipeline_github_webhook_processing",
        "description": "Uses the [Disable GitHub webhook processing](/docs/apis/rest-api/pipelines#github-webhook-processing-disable-github-webhook-processing) REST API endpoint to stop processing native GitHub webhooks without deleting repository webhooks or disabling GitHub Actions pipeline triggers.",
        "scope": "write_pipelines"
      },
      {
        "tool": "list_pipeline_schedules",
        "description": "Uses the [List pipeline schedules](/docs/apis/rest-api/pipeline-schedules#list-pipeline-schedules) REST API endpoint to list the pipeline schedules for a pipeline, including cron expression, target branch, environment variables, enabled state, and next scheduled build time.",
        "scope": "read_pipelines"
      },
      {
        "tool": "get_pipeline_schedule",
        "description": "Uses the [Get a pipeline schedule](/docs/apis/rest-api/pipeline-schedules#get-a-pipeline-schedule) REST API endpoint to retrieve details about a single pipeline schedule including its cron expression, target branch, environment variables, enabled state, last failure, and next build time.",
        "scope": "read_pipelines"
      },
      {
        "tool": "create_pipeline_schedule",
        "description": "Uses the [Create a pipeline schedule](/docs/apis/rest-api/pipeline-schedules#create-a-pipeline-schedule) REST API endpoint to create a new pipeline schedule that triggers builds on a cron-driven interval.",
        "scope": "write_pipelines"
      },
      {
        "tool": "update_pipeline_schedule",
        "description": "Uses the [Update a pipeline schedule](/docs/apis/rest-api/pipeline-schedules#update-a-pipeline-schedule) REST API endpoint to modify an existing pipeline schedule's cron expression, branch, environment variables, or enabled state.",
        "scope": "write_pipelines"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Builds

These MCP tools are used to retrieve details about existing [builds](/docs/apis/rest-api/builds) across a Buildkite organization or for a [pipeline](#available-mcp-tools-pipelines), create new builds, cancel builds, and retry builds.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_builds",
        "description": "Lists builds for [a pipeline](/docs/apis/rest-api/builds#list-builds-for-a-pipeline) or, if you omit `pipeline_slug`, [an organization](/docs/apis/rest-api/builds#list-builds-for-an-organization), newest first. Filter by state (separate multiple states with commas, for example `running,scheduled`), branch, commit, creator, creation date, or earliest finish time. Summaries include the pipeline slug, creator, and finish time when available. Use `list_jobs` for job details.",
        "scope": "read_builds"
      },
      {
        "tool": "get_build",
        "description": "Uses the [Get a build](/docs/apis/rest-api/builds#get-a-build) REST API endpoint to retrieve metadata for a specific build without jobs or expanded pipeline information. Use `list_jobs` or `get_job` when you need job information.",
        "scope": "read_builds"
      },
      {
        "tool": "get_build_test_engine_runs",
        "description": "Gets Test Engine runs data for a specific Buildkite Pipelines build, which can be used to look up test runs.",
        "scope": "read_builds"
      },
      {
        "tool": "wait_for_build",
        "description": "Waits up to 45 seconds for a build to finish or reach a block step. If `finished` is `false`, call the tool again to keep waiting.",
        "scope": "read_builds"
      },
      {
        "tool": "create_build",
        "description": "Uses the [Create a build](/docs/apis/rest-api/builds#create-a-build) REST API endpoint to trigger a new build on a Buildkite pipeline for a specific commit and branch, with optional environment variables, metadata, and author information.",
        "scope": "write_builds"
      },
      {
        "tool": "cancel_build",
        "description": "Uses the [Cancel a build](/docs/apis/rest-api/builds#cancel-a-build) REST API endpoint to cancel a running build on a Buildkite pipeline.",
        "scope": "write_builds"
      },
      {
        "tool": "rebuild_build",
        "description": "Uses the [Rebuild a build](/docs/apis/rest-api/builds#rebuild-a-build) REST API endpoint to rebuild or retry an entire build on a Buildkite pipeline.",
        "scope": "write_builds"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Build investigations

These tools diagnose a failed build or compare it with an earlier build.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "get_build_failure_summary",
        "description": "Summarizes failures that blocked the build, soft failures, canceled jobs, and jobs that never ran. Includes log excerpts, annotations, and failed Test Engine tests and their labels when available. To list job artifacts, also grant `read_artifacts`.",
        "scope": ["read_builds", "read_build_logs", "read_suites"]
      },
      {
        "tool": "compare_builds",
        "description": "Compares step outcomes, retries, and timing with the last successful build on the same branch before the target build. Set `baseline_build_number` to choose another build in the same pipeline. You can include log excerpts for new failures that block the build.",
        "scope": ["read_builds", "read_build_logs"]
      }
    ].each do |field| %>
      <tr>
        <td><code><%= field[:tool] %></code></td>
        <td>
          <%= render_markdown(text: field[:description]) %>
          <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scopes</a>: <%= field[:scope].map { |scope| "<code>#{scope}</code>" }.to_sentence %>.</p>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Jobs

Use these tools to inspect, retry, unblock, or cancel [jobs](/docs/apis/rest-api/jobs) in a [build](#available-mcp-tools-builds). Both retry tools accept `write_builds` instead of `retry_builds` if your token already has broader access.

> 📘 Promise job failure
> Jobs that use [promise job failure](/docs/pipelines/configure/promise-job-failure) can be `running` while also carrying a promised failure signal. When an AI agent investigates a failing build, it should inspect failed jobs from the [Jobs REST API](/docs/apis/rest-api/jobs) so it can include both terminally failed jobs and running jobs that have declared a promised failure.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_jobs",
        "description": "Uses the [List jobs](/docs/apis/rest-api/jobs#list-jobs) REST API endpoint to list jobs for a build, with optional state filtering and cursor-based pagination.",
        "scope": "read_builds"
      },
      {
        "tool": "get_job",
        "description": "Uses the [Get a job](/docs/apis/rest-api/jobs#get-a-job) REST API endpoint to retrieve a job by UUID. Provide `pipeline_slug` and `build_number` for a build-scoped lookup, or omit both for an organization-scoped lookup.",
        "scope": "read_builds"
      },
      {
        "tool": "get_job_concurrency",
        "description": "Uses the [Get job concurrency](/docs/apis/rest-api/jobs#get-job-concurrency) REST API endpoint to get a job's concurrency group, its concurrency limit and state, and the active jobs ahead of it in the group. The list of jobs ahead is bounded and leaves out jobs your token can't access. An empty list does not mean nothing is blocking the job.",
        "scope": "read_builds"
      },
      {
        "tool": "unblock_job",
        "description": "Uses the [Unblock a job](/docs/apis/rest-api/jobs#unblock-a-job) REST API endpoint to unblock a blocked job in a Buildkite build to allow it to continue execution.",
        "scope": "write_builds"
      },
      {
        "tool": "retry_job",
        "description": "Uses the [Retry a job](/docs/apis/rest-api/jobs#retry-a-job) REST API endpoint to retry a specific job that failed or timed out in a Buildkite build.",
        "scope": "retry_builds"
      },
      {
        "tool": "retry_failed_jobs",
        "description": "Retries only jobs that failed because of infrastructure problems. Reports which jobs it retried or skipped and why. Set `dry_run` to `true` to preview the retries.",
        "scope": ["read_builds", "retry_builds"]
      },
      {
        "tool": "cancel_job",
        "description": "Uses the [Cancel a job](/docs/apis/rest-api/jobs#cancel-a-job) REST API endpoint to cancel one command job. This can cause the build to fail. Use `cancel_build` to cancel the whole build.",
        "scope": "write_builds"
      },
      {
        "tool": "get_job_env",
        "description": "Uses the [Get a job's environment variables](/docs/apis/rest-api/jobs#get-a-jobs-environment-variables) REST API endpoint to retrieve the environment variables for a specific job in a Buildkite build.",
        "scope": "read_job_env"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scopes</a>: <%= Array(field[:scope]).map { |scope| "<code>#{scope}</code>" }.to_sentence %>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Logs

These MCP tools are used to process the logs of [jobs](#available-mcp-tools-jobs), for the benefit of your AI tool or agent. These MCP tools leverage the [Buildkite Logs Search & Query Library](https://github.com/buildkite/buildkite-logs?tab=readme-ov-file#buildkite-logs-search--query-library) (used by the Buildkite MCP server), which converts the complex Buildkite logs returned by the Buildkite platform into [Parquet file](https://parquet.apache.org/docs/file-format/) versions of these log files, making the logs more consumable for AI tools, agents and large language models (LLMs).

The `read_logs`, `tail_logs`, and `search_logs` tools can access a job's logs even after the job has been retried. To inspect the original job's logs, use the job ID from the retry job's `retry_source.job_id` field returned by `list_jobs` or `get_job`.

For improved performance, these Parquet log files are also cached and stored. Learn more about this in [Smart caching and storage](#smart-caching-and-storage).

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "search_logs",
        "description": "Search log entries using regex patterns with optional context lines."
      },
      {
        "tool": "tail_logs",
        "description": "Show the last N entries from the log file (that is, N lines for recent errors and status checks)."
      },
      {
        "tool": "read_logs",
        "description": "Read log entries from the file, optionally starting from a specific row number."
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Artifacts

These MCP tools are used to retrieve details about artifacts from a pipeline [build](#available-mcp-tools-builds), as well as obtain the artifacts themselves.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_artifacts_for_build",
        "description": "Uses the [List artifacts for a build](/docs/apis/rest-api/artifacts#list-artifacts-for-a-build) REST API endpoint to list a build's artifacts across all of its jobs, including file details, paths, sizes, MIME types, and download URLs.",
        "scope": "read_artifacts"
      },
      {
        "tool": "list_artifacts_for_job",
        "description": "Uses the [List artifacts for a job](/docs/apis/rest-api/artifacts#list-artifacts-for-a-job) REST API endpoint to list an individual job's artifacts, including file details, paths, sizes, MIME types, and download URLs.",
        "scope": "read_artifacts"
      },
      {
        "tool": "get_artifact",
        "description": "Uses the [Download an artifact](/docs/apis/rest-api/artifacts#download-an-artifact) REST API endpoint to download a specific artifact's content. The content is returned base64-encoded.",
        "scope": "read_artifacts"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Annotations

These MCP tools are used to retrieve details about the annotations resulting from a pipeline [build](#available-mcp-tools-builds), or create annotations for a build or job.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_annotations",
        "description": "Lists annotations for [a build](/docs/apis/rest-api/annotations#list-annotations-for-a-build) or [a job](/docs/apis/rest-api/annotations#list-annotations-for-a-job). By default, `body` contains unrendered Markdown or HTML. Set `body_format` to `html` to return rendered HTML in `body_html` instead.",
        "scope": "read_builds"
      },
      {
        "tool": "create_annotation",
        "description": "Uses the [Create an annotation on a build](/docs/apis/rest-api/annotations#create-an-annotation-on-a-build) or [Create an annotation on a job](/docs/apis/rest-api/annotations#create-an-annotation-on-a-job) REST API endpoint to create an annotation on a build or specific job.",
        "scope": "write_builds"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Tests

These MCP tools retrieve Buildkite Test Engine [tests](/docs/pipelines/glossary#test), their [runs](/docs/pipelines/glossary#run), including failed test executions, and [test suites](/docs/pipelines/configure/tests/test-suites).

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_test_suites_for_pipeline",
        "description": "Uses the [List suites for a pipeline](/docs/apis/rest-api/test-engine/suites#list-suites-for-a-pipeline) REST API endpoint to list the Test Engine test suites that have recorded runs for a pipeline. Use it to find the test suite slug that other Test Engine tools require.",
        "scope": "read_suites"
      },
      {
        "tool": "list_tests",
        "description": "Uses the [List tests](/docs/apis/rest-api/test-engine/tests#list-tests) REST API endpoint to list tests in a Buildkite Test Engine test suite, with execution metrics aggregated over a selected time range. Supports filtering, metric sorting, and pagination.",
        "scope": "read_suites"
      },
      {
        "tool": "list_tests_for_build",
        "description": "Uses the [List tests for a build](/docs/apis/rest-api/test-engine/build-tests#list-tests-for-a-build) REST API endpoint to list tests and their execution metrics for a Buildkite Pipelines build. Requires the build UUID, not the build number. Supports filtering, metric sorting, and pagination.",
        "scope": "read_suites"
      },
      {
        "tool": "get_test",
        "description": "Uses the [Get a test](/docs/apis/rest-api/test-engine/tests#get-a-test) REST API endpoint to retrieve a specific test in Buildkite Test Engine. This provides additional metadata for failed test executions, including the `transition_count_score` and `probabilistic_flakiness_score` flakiness scores. Each score is only returned when the test suite has a monitor of that type that has scored the test.",
        "scope": "read_suites"
      },
      {
        "tool": "list_test_runs",
        "description": "Uses the [List all runs](/docs/apis/rest-api/test-engine/runs#list-all-runs) REST API endpoint to list all test runs for a test suite in Buildkite Test Engine.",
        "scope": "read_suites"
      },
      {
        "tool": "get_test_run",
        "description": "Uses the [Get a run](/docs/apis/rest-api/test-engine/runs#get-a-run) REST API endpoint to retrieve a specific test run in Buildkite Test Engine.",
        "scope": "read_suites"
      },
      {
        "tool": "get_failed_executions",
        "description": "Uses the [Get failed execution data](/docs/apis/rest-api/test-engine/runs#get-failed-execution-data) REST API endpoint to retrieve failed test executions for a specific test run in Buildkite Test Engine. Optionally retrieves the expanded failure details such as full error messages and stack traces.",
        "scope": "read_suites"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Test execution performance

These MCP tools find slow Buildkite Test Engine test executions and summarize their [OpenTelemetry trace data](/docs/pipelines/configure/tests/test-collection/opentelemetry) for an execution, a build, or a test suite. The span aggregate tools report durations in nanoseconds.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "slowest_executions_for_build",
        "description": "Lists the slowest test executions for a build, slowest first, and whether each has a trace that `read_execution_trace` can read.",
        "scope": "read_suites"
      },
      {
        "tool": "read_execution_trace",
        "description": "Uses the [Get the trace for an execution](/docs/apis/rest-api/test-engine/execution-traces#get-the-trace-for-an-execution) REST API endpoint to read an OpenTelemetry trace summary for a test execution, including category rollups and the slowest spans.",
        "scope": "read_suites"
      },
      {
        "tool": "list_span_aggregate_scopes",
        "description": "Uses the [List span aggregate scopes for a suite](/docs/apis/rest-api/test-engine/span-aggregates#list-span-aggregate-scopes-for-a-suite) REST API endpoint to list the OpenTelemetry instrumentation scopes in a test suite, longest total span duration first. Use it to find suite-wide bottlenecks.",
        "scope": "read_suites"
      },
      {
        "tool": "list_span_aggregate_scopes_for_build",
        "description": "Uses the [List span aggregate scopes for a build](/docs/apis/rest-api/test-engine/span-aggregates#list-span-aggregate-scopes-for-a-build) REST API endpoint to list the OpenTelemetry instrumentation scopes across a build, longest total span duration first. Use it to find build-wide bottlenecks.",
        "scope": "read_suites"
      },
      {
        "tool": "list_span_aggregate_names",
        "description": "Uses the [Get span name statistics for a scope in a suite](/docs/apis/rest-api/test-engine/span-aggregates#get-span-name-statistics-for-a-scope-in-a-suite) REST API endpoint to list the top span names in an instrumentation scope for a test suite, with counts and duration statistics.",
        "scope": "read_suites"
      },
      {
        "tool": "list_span_aggregate_names_for_build",
        "description": "Uses the [Get span name statistics for a scope in a build](/docs/apis/rest-api/test-engine/span-aggregates#get-span-name-statistics-for-a-scope-in-a-build) REST API endpoint to list the top span names in an instrumentation scope across a build, with counts and duration statistics.",
        "scope": "read_suites"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Test workflows

These MCP tools retrieve the Buildkite Test Engine [workflows](/docs/pipelines/configure/tests/workflows) configured for a test suite. These tools return configuration, not a record of which actions have run.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_test_workflows",
        "description": "Uses the [List workflows](/docs/apis/rest-api/test-engine/workflows#list-workflows) REST API endpoint to list a test suite's workflows, newest first, with their monitors, filters, and actions. Webhook endpoints are redacted.",
        "scope": "read_suites"
      },
      {
        "tool": "get_test_workflow",
        "description": "Uses the [Get a workflow](/docs/apis/rest-api/test-engine/workflows#get-a-workflow) REST API endpoint to retrieve a specific workflow by its UUID. Webhook endpoints are redacted.",
        "scope": "read_suites"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

### Test Scheduler pools

> 📘 Private preview feature
> Test Scheduler is in private preview and must be enabled for your Buildkite organization. To request access, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

These MCP tools retrieve [Test Scheduler](/docs/pipelines/configure/tests/test-scheduler) pools and their progress. Unlike the other Buildkite Test Engine tools, they require the `read_test_pool` scope rather than `read_suites`.

<table>
  <thead>
    <tr>
      <th style="width:20%">Tool</th>
      <th style="width:80%">Description</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "tool": "list_test_pools",
        "description": "Uses the [List pools](/docs/apis/rest-api/test-engine/test-scheduler#list-pools) REST API endpoint to find Test Scheduler pools for a pipeline and build. Returns one page of results.",
        "scope": "read_test_pool"
      },
      {
        "tool": "get_test_pool",
        "description": "Uses the [Get a pool](/docs/apis/rest-api/test-engine/test-scheduler#get-a-pool) REST API endpoint to retrieve a Test Scheduler pool's state, error, retry and lease policies, and expiry.",
        "scope": "read_test_pool"
      },
      {
        "tool": "get_test_pool_metrics",
        "description": "Uses the [Get pool metrics](/docs/apis/rest-api/test-engine/test-scheduler#get-pool-metrics) REST API endpoint to retrieve a Test Scheduler pool's progress, including entry and attempt counts, estimated workload, and lease holds.",
        "scope": "read_test_pool"
      }
    ].select { |field| field[:tool] }.each do |field| %>
      <tr>
        <td>
          <code><%= field[:tool] %></code>
         </td>
        <td>
          <p><%= render_markdown(text: field[:description]) %></p>
          <% if field[:scope] %>
            <p>Required <a href="/docs/apis/managing-api-tokens#token-scopes">token scope</a>: <code><%= field[:scope] %></code>.</p>
          <% end %>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

## Smart caching and storage

To improve performance in accessing log data from the Buildkite platform, the Buildkite MCP server downloads and stores the [logs of jobs](/docs/apis/rest-api/jobs#get-a-jobs-log-output) in [Parquet file format](https://parquet.apache.org/docs/file-format/) to either of the following areas.

- For the [local MCP server](/docs/apis/mcp-server#types-of-mcp-servers-local-mcp-server), on the file system of the machine running the MCP server.

- For the [remote MCP server](/docs/apis/mcp-server#types-of-mcp-servers-remote-mcp-server), in a dedicated area of the Buildkite platform.

These Parquet log files are stored and managed by the MCP server and all interactions with these files are managed by the [MCP server's log tools](#available-mcp-tools-logs).

If the job is in a terminal state (for example, the job was completed successfully, had failed, or was canceled), then the job's Parquet format logs are downloaded and stored indefinitely.

If the job is in a non-terminal state (for example, the job is still running or is blocked), then the job's Parquet logs are retained for 30 seconds.

### Storage locations

If you are running the [local MCP server](/docs/apis/mcp-server/local/installing), the following table indicates the default locations for these Parquet log files.

<table>
  <thead>
    <tr>
      <th style="width:55%">Environment</th>
      <th style="width:45%">Default Parquet log file location</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        "environment": "A physical machine (for example, a desktop or laptop computer)",
        "default_location": "The `.bklog` sub-directory of the home directory."
      },
      {
        "environment": "A containerized environment (for example, using Docker or Kubernetes)",
        "default_location": "The `/tmp/bklog` sub-directory of the file system's root directory level."
      }
    ].select { |field| field[:environment] }.each do |field| %>
      <tr>
        <td>
          <p><%= field[:environment] %></p>
         </td>
        <td>
          <p><%= render_markdown(text: field[:default_location]) %></p>
        </td>
      </tr>
    <% end %>
  </tbody>
</table>

You can override these default Parquet log file locations through the `$BKLOG_CACHE_URL` environment variable, which can be used with either a local file system path or an `s3://` path, where the latter may be better suited for pipeline usage, for example:

```bash
# Local development with persistent cache
export BKLOG_CACHE_URL="file:///Users/me/bklog-cache"

# Shared cache across build agents
export BKLOG_CACHE_URL="s3://ci-logs-cache/buildkite/"
```

## The AGENTS.md file

The [`AGENTS.md` file](https://agents.md/) is used to help guide your AI tool or agent to work on a project. Depending on which AI tool or agent you use, this file might use a different name, such as `CLAUDE.md` for Claude Code.

Buildkite recommends configuring your project's `AGENTS.md` file by adding a hint like the following to help your AI tool or agent to use the Buildkite MCP server and its tools with your project:

```markdown
- **CI/CD**: `my-buildkite-organization` Buildkite organization, `my-pipeline` pipeline slug for build and test (`.buildkite/pipeline.yml`), `my-pipeline-release` pipeline slug for releases (`.buildkite/pipeline.release.yml`)
```

You should replace your Buildkite organization, pipeline slugs, and pipeline file names with those applicable to your project.

Add this hint to an appropriate section within your `AGENTS.md` file. For example, for a typical development project, you might add this hint to a series of existing ones in a section about architecture.
