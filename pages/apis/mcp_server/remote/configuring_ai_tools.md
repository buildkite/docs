---
description: "Set up the remote Buildkite MCP server at https://mcp.buildkite.com/mcp with OAuth in Amp, Claude Code, Codex, Cursor, Visual Studio Code, and other AI tools."
---

# Configuring AI tools with the remote MCP server

For interactive AI tools, use the [remote Buildkite MCP server](/docs/apis/mcp-server) URL:

```url
https://mcp.buildkite.com/mcp
```

Follow the instructions for [Amp](#amp), [Claude Code](#claude-code), [Codex](#codex), [Claude Desktop](#claude-desktop), [Cursor](#cursor), [Goose](#goose), [Visual Studio Code](#visual-studio-code), or [Windsurf](#windsurf). On your first connection, [authorize access using OAuth](/docs/apis/mcp-server#how-remote-oauth-works) in your browser.

For agents that can't complete OAuth, use [API token pass-through](#api-token-pass-through-for-headless-agents). If you run the server locally, [configure your AI tool for the local MCP server](/docs/apis/mcp-server/local/configuring-ai-tools) instead.

For centrally managed access across engineers and AI clients, see [Using an MCP gateway](/docs/apis/mcp-server/remote/gateways). If your client or gateway caches `tools/list` responses, follow the [tool-definition caching guidance](/docs/apis/mcp-server/tools#caching-tool-definitions) to avoid stale schemas after server updates.

## Organization IP allowlist considerations

If your Buildkite organization has an [API IP allowlist](/docs/apis/managing-api-tokens#restricting-api-access-by-ip-address) configured, you must add Buildkite's egress IP addresses to this allowlist for the remote MCP server to function. The remote MCP server makes API calls from Buildkite's infrastructure, and these requests are subject to your organization's API IP allowlist. Buildkite's current egress IP addresses are provided from the [meta API endpoint](/docs/apis/rest-api/meta).

## API token pass-through for headless agents

For headless agents and background services that already have a [Buildkite API access token](/docs/apis/managing-api-tokens), configure the remote MCP server with the API token pass-through endpoint:

```url
https://mcp.buildkite.com/direct
```

Configure your AI tool or agent to send the token in an `Authorization` header:

```url
Authorization: Bearer bkua_xxxxx
```

The remote MCP server forwards this token to the Buildkite REST API. The token scopes determine which MCP tool calls can complete successfully. Use the minimum token scopes required by the agent.

To enforce read-only access across all toolsets, configure your AI tool or agent with the read-only endpoint:

```url
https://mcp.buildkite.com/direct/readonly
```

To enable a single toolset, append `/x/{toolset.name}` to the endpoint. For example, to enable the `pipelines` toolset:

```url
https://mcp.buildkite.com/direct/x/pipelines
```

To enable the same toolset with read-only access, append `/readonly` to the endpoint:

```url
https://mcp.buildkite.com/direct/x/pipelines/readonly
```

To enable multiple toolsets, configure your AI tool or agent with the `/direct` endpoint and include the `X-Buildkite-Toolsets` header:

```url
https://mcp.buildkite.com/direct
Authorization: Bearer bkua_xxxxx
X-Buildkite-Toolsets: user,pipelines,builds
```

You can also use the `X-Buildkite-Readonly: true` header with `/direct` to enforce read-only access. If both the path and header configure the same option, the request fails.

For interactive AI tools that can complete OAuth, use the OAuth-based remote MCP server at `https://mcp.buildkite.com/mcp`.

### Using token exchange with an MCP gateway

For a single-user example and instructions for mapping workplace identities to Buildkite users, see [Token exchange example](/docs/apis/mcp-server/remote/gateways#configure-a-buildkite-upstream-token-exchange-example).

## Read-only access boundaries

Read-only mode limits what an AI agent can do through this MCP connection. It doesn't stop the agent from using other tools. The `/readonly` endpoint and the `X-Buildkite-Readonly: true` header both hide write tools. The OAuth read-only endpoint also gives the agent a token that can only read. With API token pass-through, the token keeps its existing scopes, so it can still make changes outside this connection.

An AI agent with shell access can also use the [Buildkite CLI](/docs/platform/cli) (`bk`) or call the API directly. If those paths use separate credentials with write access, the AI agent can still make changes, even when its MCP connection is read-only. For example, after an MCP authentication failure, an AI agent might try an already authenticated CLI session and act with that session's permissions.

To keep an AI workflow read-only:

- Restrict the [API token scopes](/docs/apis/managing-api-tokens#token-scopes) and organization access of every credential available to the AI agent, including tokens used by the CLI and tokens in environment variables.
- Remove write-capable credentials from the AI agent's environment, or use an isolated environment without access to your personal CLI configuration.
- Configure your AI client or gateway to require approval for alternative access paths, including shell commands. A prompt telling the AI agent not to write is not an access control.

See [Tool annotations and access control](/docs/apis/mcp-server/tools#tool-annotations-and-access-control) for how MCP clients and gateways can classify tool calls.

## Preselect an organization for OAuth

To preselect an organization on the OAuth authorization page, add its slug to the remote MCP server URL:

```url
https://mcp.buildkite.com/mcp?organization=your-organization
```

You can use `organization_uuid` instead when you have the organization's UUID. The organization parameter works with toolset and read-only URLs too—for example, `https://mcp.buildkite.com/mcp/x/pipelines/readonly?organization=your-organization`.

The organization is a hint, not an access control. The organization is preselected only when you can authorize it.

## Connect to multiple organizations

If you're a member of more than one Buildkite organization, use the organization parameter to make it clear which organization each MCP connection authorizes. Add a separate MCP connection for each organization, each with its own `organization` parameter and a distinct server name. For example, with [Claude Code](#claude-code):

```bash
claude mcp add --transport http buildkite-acme "https://mcp.buildkite.com/mcp?organization=acme"
claude mcp add --transport http buildkite-other "https://mcp.buildkite.com/mcp?organization=other"
```

With distinct server names, you and your AI agents can tell which organization a tool call acts on.

## Amp

You can configure [Amp](https://ampcode.com/) with the remote Buildkite MCP server by adding the following JSON configuration to your [Amp `settings.json` file](https://ampcode.com/docs/cli/settings). This configuration uses the `mcp-remote` command argument to allow OAuth authorization. For more about this configuration type, see [MCP](https://ampcode.com/docs/customize/mcp) in the Amp documentation.

```json
{
  "amp.mcpServers": {
    "buildkite": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://mcp.buildkite.com/mcp?organization=your-organization"
      ]
    }
  }
}
```

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Amp for this Buildkite organization.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Amp](#amp), you can add the following headers to this configuration, for example:

```json
{
  "amp.mcpServers": {
    "buildkite-read-only-toolsets": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://mcp.buildkite.com/mcp/readonly",
        "--header",
        "X-Buildkite-Toolsets: user,pipelines,builds"
      ]
    }
  }
}
```

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>

## Claude Code

After [installing Claude Code](https://docs.anthropic.com/en/docs/claude-code/overview), run this command in your project directory:

<%= render_markdown partial: 'apis/mcp_server/remote/claude_code_setup' %>

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Claude Code for this Buildkite organization.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Claude Code](#claude-code), you can add the following header configurations to this command, for example:

```bash
claude mcp add --transport http buildkite-read-only-toolsets https://mcp.buildkite.com/mcp/readonly --header "X-Buildkite-Toolsets: user,pipelines,builds"
```

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>

## Codex

You can configure [Codex](https://developers.openai.com/codex/mcp) with the remote Buildkite MCP server by adding the following configuration to your Codex `config.toml` file.

```toml
[mcp_servers.buildkite]
url = "https://mcp.buildkite.com/mcp"
```

Run the following command to start the OAuth login:

```bash
codex mcp login buildkite
```

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

The remote Buildkite MCP server is now available in Codex for the organization you authorized. Use `/mcp` in Codex to check the connection and available tools.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, update the URL and add headers to the configuration. For example:

```toml
[mcp_servers.buildkite-read-only-toolsets]
url = "https://mcp.buildkite.com/mcp/readonly"
http_headers = { X-Buildkite-Toolsets = "user,pipelines,builds" }
```

Run `codex mcp login buildkite-read-only-toolsets` to authorize this connection.

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>

## Claude Desktop

You can configure [Claude Desktop](https://claude.ai/download) with the remote Buildkite MCP server, by creating a custom connector for this MCP server in Claude Desktop.

> 📘
> This process assumes you are on an Enterprise or Team plan (with either the Owner or Primary Owner role), or a Pro or Max plan for Claude Desktop.

1. Select **Settings** > **Connectors**.

    **Note:** If you're on an Enterprise or Team plan, select **Admin settings** > **Connectors** instead.

1. Toward the end of the **Connectors** page, select the **Add custom connector** button.
1. In the **Add custom connector** dialog, for the **Name** field, specify **Buildkite**.
1. For the **Remote MCP server URL** field, specify `https://mcp.buildkite.com/mcp`.
1. Select **Add** to complete the configuration.
1. On the **Settings** > **Connectors** page, select the **Connect** button for **Buildkite** to connect to the remote MCP server.

    **Note:** If you are on the Enterprise or Team plan, to access this **Connect** button, you may need to select the **Your connectors** tab first.

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Claude Desktop for this Buildkite organization.

If you need more assistance with this process, follow Anthropic's guidelines for [Getting Started with Custom Connectors](https://support.anthropic.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp#h_3d1a65aded).

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Claude Desktop](#claude-desktop), follow this [create custom connector procedure](#claude-desktop) by implementing the [URL extension approach](/docs/apis/mcp-server/tools/toolsets#configuring-the-remote-mcp-server-using-a-url-extension) when enabling the toolset, with the following updates:

- For the **Name** field, specify a name that better describes the custom connector. For example, **Buildkite - pipelines toolset** for the `pipelines` toolset.
- For the **Remote MCP server URL** field, specify the enabled toolset for the remote MCP server. For example, `https://mcp.buildkite.com/mcp/x/pipelines`.

    **Note:** If you also want to enforce read-only access for the tools in this toolset, append `/readonly` to this URL, for example, `https://mcp.buildkite.com/mcp/x/pipelines/readonly`.

Repeat this process for each toolset you want to enable. You will have multiple custom connectors for the Buildkite MCP server. To use them together, connect to each one during your Claude Desktop sessions.

## Cursor

The recommended way to install the remote Buildkite MCP server in [Cursor](https://cursor.com/) is through the [Buildkite plugin on the Cursor Marketplace](https://cursor.com/marketplace/buildkite). This way, both the Buildkite MCP server and the accompanying Buildkite skills will be installed in one step.

You can also install only the remote Buildkite MCP server with one click, using the deep link button below. Clicking the button will open Cursor and prompt you to confirm the installation on the **MCP & Integrations** page.

<a class="light-only no-decoration" href="https://cursor.com/en-US/install-mcp?name=buildkite&config=eyJ1cmwiOiJodHRwczovL21jcC5idWlsZGtpdGUuY29tL21jcCJ9" target="_blank" rel="nofollow"><img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="Add Buildkite MCP server to Cursor" height="32" /></a><a class="dark-only no-decoration" href="https://cursor.com/en-US/install-mcp?name=buildkite&config=eyJ1cmwiOiJodHRwczovL21jcC5idWlsZGtpdGUuY29tL21jcCJ9" target="_blank" rel="nofollow"><img src="https://cursor.com/deeplink/mcp-install-light.svg" alt="Add Buildkite MCP server to Cursor" height="32" /></a>

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Cursor for this Buildkite organization.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Cursor](#cursor), you can add the following headers to this configuration, for example:

```json
{
  "mcpServers": {
    "buildkite-read-only-toolsets": {
      "url": "https://mcp.buildkite.com/mcp/readonly",
      "headers": {
        "X-Buildkite-Toolsets": "user,pipelines,builds"
      }
    }
  }
}
```

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>

## Goose

[Goose](https://github.com/aaif-goose/goose) is a local AI tool and agent that can be configured with different [LLM (AI model) providers](https://goose-docs.ai/docs/getting-started/providers).

You can configure Goose with the remote Buildkite MCP server by adding the relevant configuration to the `extensions:` section of your [Goose `config.yaml` file](https://goose-docs.ai/docs/getting-started/using-extensions#config-entry).

```yaml
extensions:
  buildkite:
    enabled: true
    type: streamable_http
    name: buildkite
    uri: https://mcp.buildkite.com/mcp
    envs: {}
    env_keys: []
    headers: {}
    description: ''
    timeout: 300
    bundled: null
    available_tools: []
```

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Goose for this Buildkite organization.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Goose](#goose), you can add the following headers to this configuration, for example:

```yaml
extensions:
  buildkitereadonlytoolsets:
    enabled: true
    type: streamable_http
    name: buildkitereadonlytoolsets
    uri: https://mcp.buildkite.com/mcp/readonly
    envs: {}
    env_keys: []
    headers:
      X-Buildkite-Toolsets: user,pipelines,builds
    description: ''
    timeout: 300
    bundled: null
    available_tools: []
```

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>

## Visual Studio Code

You can configure [Visual Studio Code](https://code.visualstudio.com/) with the remote Buildkite MCP server by adding the relevant configuration to your [`mcp.json` file](https://code.visualstudio.com/docs/agents/reference/mcp-configuration#_configuration-file) in Visual Studio Code.

```json
{
  "servers": {
    "buildkite": {
      "url": "https://mcp.buildkite.com/mcp",
      "type": "http"
    }
  }
}
```

Alternatively, you can initiate this process through the Visual Studio Code interface. To do this:

1. In the [Command Palette](https://code.visualstudio.com/docs/editing/getting-started#_access-commands-with-the-command-palette), find and select the **MCP: Add Server** command.
1. Select **HTTP (HTTP or Server-Sent Events)** to start configuring a remote MCP server.
1. For **Enter Server URL**, specify `https://mcp.buildkite.com/mcp`.
1. For **Enter Server ID**, specify `buildkite`.

    Follow the remaining prompts to complete this configuration process.

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Visual Studio Code for this Buildkite organization.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Visual Studio Code](#visual-studio-code), you can add the following headers to your `mcp.json` configuration file, for example:

```json
{
  "servers": {
    "buildkite-read-only-toolsets": {
      "url": "https://mcp.buildkite.com/mcp/readonly",
      "type": "http",
      "headers": {
        "X-Buildkite-Toolsets": "user,pipelines,builds"
      }
    }
  }
}
```

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>

## Windsurf

You can configure [Windsurf](https://windsurf.com/) with the remote Buildkite MCP server by adding the relevant configuration to your [`mcp_config.json` file](https://docs.windsurf.com/windsurf/cascade/mcp#mcp-config-json) in Windsurf.

```json
{
  "mcpServers": {
    "buildkite": {
      "url": "https://mcp.buildkite.com/mcp"
    }
  }
}
```

<%= render_markdown partial: 'apis/mcp_server/buildkite_oauth_token' %>

You're now ready to use Buildkite's remote MCP server through Windsurf for this Buildkite organization.

### Toolsets and read-only access

To enable [toolsets](/docs/apis/mcp-server/tools/toolsets) or [configure read-only access](/docs/apis/mcp-server#read-only-remote-mcp-server), or both, for the remote MCP server with [Windsurf](#windsurf), you can add the following headers to your `mcp_config.json` configuration file, for example:

```json
{
  "mcpServers": {
    "buildkite-read-only-toolsets": {
      "url": "https://mcp.buildkite.com/mcp/readonly",
      "headers": {
        "X-Buildkite-Toolsets": "user,pipelines,builds"
      }
    }
  }
}
```

<%= render_markdown partial: 'apis/mcp_server/remote/mcp_server_toolset_config_additions' %>
