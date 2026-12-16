# Using an MCP gateway

An _MCP gateway_ sits between your AI clients and the [Buildkite MCP server](/docs/apis/mcp-server). Instead of connecting each client directly to Buildkite, you publish a gateway connection that your engineers can use from supported AI tools.

A gateway can provide a central place to:

- Roll out Buildkite MCP access across engineers and compatible AI clients without a separate Buildkite plugin for each client.
- Authenticate employees and apply access policies or approval requirements to tool calls.
- Set usage limits and audit tool calls by user.
- Route requests to Buildkite and other MCP servers through one service.

These capabilities depend on your gateway and each client's support for its transport and authentication method. If you only need an individual connection without shared policies or auditing, [connect your AI tool directly](/docs/apis/mcp-server/remote/configuring-ai-tools). A gateway adds a service to operate. It does not bypass Buildkite permissions or make an unsupported client compatible with MCP.

Clients authenticate to the gateway. The gateway applies its access policy and uses a separate credential to call Buildkite:

```text
AI client
    | Gateway credential
    v
MCP gateway (authenticate, authorize, and route)
    | Buildkite credential
    v
Remote Buildkite MCP server
```

> 🚧 Keep tool definitions current
> Disable `tools/list` caching or limit cached definitions to 30 seconds. Stale schemas can prevent agents from calling tools after a remote MCP deployment. Apply this policy to the gateway and downstream clients. See [Caching tool definitions](/docs/apis/mcp-server/tools#caching-tool-definitions).

## Authentication options

Authentication from a client to your gateway is separate from authentication from the gateway to Buildkite. Choose how the gateway obtains the upstream credential:

Method | Upstream endpoint and considerations
--- | ---
OAuth | Use `https://mcp.buildkite.com/mcp` or `/mcp/readonly` when users can authorize access interactively. The gateway must support upstream OAuth per user. If it refreshes credentials, save the replacement refresh token and use it for the next refresh. See [Token lifetime and refresh](/docs/platform/security/oauth#token-lifetime-and-refresh).
API access tokens | Use `https://mcp.buildkite.com/direct` or `/direct/readonly`. The gateway sends a [Buildkite API access token](/docs/apis/managing-api-tokens) in the upstream `Authorization` header. Access follows the token owner's permissions, organization access, and scopes. All clients using one shared token act as its owner, not as separate Buildkite users.
OAuth Token Exchange | Use `/direct` or `/direct/readonly` with short-lived Buildkite tokens minted for mapped users. The gateway authenticates employees, maps their verified identities to authorized Buildkite users, and caches tokens separately for each user, organization, and scope configuration. [OAuth Token Exchange](/docs/apis/oauth-token-exchange) requires an Enterprise plan and must be enabled by Buildkite.
{: class="responsive-table"}

Cache authentication tokens according to their expiry and revocation requirements. The 30-second tool-definition cache recommendation is not a token refresh interval. Reuse token exchange credentials until they need renewal rather than exchanging a new token for every tool call.

## Configure a Buildkite upstream

Use your gateway's upstream MCP configuration to connect to Buildkite. The following procedure describes the required settings rather than a configuration format for a specific gateway:

1. Set the upstream URL for your [authentication method](#authentication-options). For interactive OAuth, start with `https://mcp.buildkite.com/mcp/readonly`. For API tokens or token exchange, use:

    ```url
    https://mcp.buildkite.com/direct/readonly
    ```

1. Configure the gateway to use Streamable HTTP and send the appropriate Buildkite credential in the upstream header:

    ```text
    Authorization: Bearer YOUR_BUILDKITE_TOKEN
    ```

    Keep the upstream credential in the gateway, not in client configuration. Store static API tokens in a secret store. Authenticate clients to the gateway separately, and replace their gateway credential before forwarding requests to Buildkite.

1. Restrict the available [toolsets](/docs/apis/mcp-server/tools/toolsets) if needed. For example, use `https://mcp.buildkite.com/direct/x/pipelines/readonly` for read-only pipeline tools. Have the gateway choose the upstream URL and headers. Do not let callers override your restrictions.
1. Configure [tool-definition caching](/docs/apis/mcp-server/tools#caching-tool-definitions) so downstream clients can receive refreshed definitions, not only the catalog loaded when the gateway starts.
1. Publish the gateway URL to clients using your organization's client configuration or connector rollout process. Clients connect to the gateway URL, not the upstream Buildkite URL.
1. [Verify the connection](#verify-the-connection) before giving users access.

Preserve MCP streaming and protocol headers through the proxy. If you expose `wait_for_build`, allow more than 55 seconds for a response: up to 45 seconds for polling, up to 10 seconds for fetching annotations, plus time for proxy and network overhead.

### Token exchange example

The [single-user MCP gateway example](https://github.com/buildkite/tokenexchange/tree/main/examples/mcp_gateway) provides a Go reverse proxy that authenticates a separate gateway credential, exchanges a signed assertion for a short-lived Buildkite token, and forwards requests to `https://mcp.buildkite.com/direct/readonly`.

1. Register an application using the [OAuth Token Exchange setup instructions](/docs/apis/oauth-token-exchange#setup). Then follow the [example's run instructions](https://github.com/buildkite/tokenexchange/tree/main/examples/mcp_gateway#run) to start the proxy.
1. Configure a Streamable HTTP MCP client with the example's local gateway URL, `http://127.0.0.1:8080/mcp`, and an `Authorization: Bearer` header containing the generated `GATEWAY_TOKEN` value. Do not use a Buildkite API token as the client credential.
1. Discover tools through the gateway and call `list_pipelines` for your organization. The example requests `read_pipelines` by default.

> 🚧 Local demonstration only
> The example listens only on loopback. Anyone with the demo secret acts as the one configured Buildkite user. For workplace deployments, [configure a multi-user gateway](#implementing-a-multi-user-gateway).

When using the [Go token exchange library](/docs/apis/oauth-token-exchange#example-client), explicitly allow the MCP origin when constructing the upstream client with a cached token source:

```go
client := tokenexchange.NewClient(source, "https://mcp.buildkite.com")
```

The MCP origin is not one of the library's default authenticated origins. Supplying custom origins replaces those defaults.

## Implementing a multi-user gateway

Extend the example into a centrally managed service with these changes:

1. Replace the shared demo secret with workplace authentication supported by your MCP clients, such as signed OAuth access tokens issued for your gateway. Validate the token's signature, issuer, audience, and expiry. Token exchange does not authenticate employees to the gateway.
1. Maintain an administrator-controlled mapping from a stable workplace identity, such as the verified issuer and subject, to an authorized Buildkite user UUID, organization, and scopes. Buildkite doesn't store this mapping, and users don't need to authorize the token exchange application individually. You can populate the mapping in advance or sync it from your identity provider. Each mapped user must already be an active member of the Buildkite organization, because token exchange doesn't create users. Check the current mapping on every request, so that removed or disabled identities are rejected immediately. Do not accept caller-supplied Buildkite subjects.
1. Create an exchanger and cached token source for each Buildkite user, organization, and scope configuration. Reuse both across requests without changing the configured Buildkite user. Limit the cache size, remove idle entries, and discard affected entries when you revoke access.
1. Bind each gateway session to the authenticated identity. Preserve MCP session headers, but strip caller credentials, cookies, query parameters, and routing headers before forwarding requests to the fixed upstream route.

This guide uses `/direct/readonly` with read scopes as a least-privilege default. Token exchange also supports write scopes. To let clients use write tools, grant only the write scopes they need, and fix the upstream route to `/direct` or `/direct/x/{toolset}` instead. Clients then act with the mapped user's Buildkite permissions.

The following sketch describes the request handler, not runnable code or additional library APIs:

```text
identity = authenticate_gateway_request(request)
binding = authorize_current_mapping(identity.issuer, identity.subject)
if binding is missing or disabled:
    reject request before any token exchange or upstream call

key = (binding.user_uuid, binding.organization, binding.scopes)
source = get_or_create_cached_source(key)
forward_with_buildkite_token(request, source, fixed_upstream_route)
```

## Verify the connection

Test through the gateway with the AI clients you plan to support:

1. Connect to the gateway, refresh the tool list, and make a permitted read call. On a read-only route, confirm that write tools are unavailable.
1. For a multi-user gateway, test with two users who have different Buildkite access. Confirm that each user sees only the data they can access and cannot use the other user's session.
1. Verify that rejected users never reach the token endpoint or upstream MCP server. Confirm that callers cannot override the configured route or toolsets.
1. Check that an expired credential can renew when supported. Revoke access for a test user and confirm that the user can no longer call tools, even from an existing client session.

If an upstream call fails, preserve the status and error details needed for diagnosis. For example, when the gateway handles upstream OAuth, use the `WWW-Authenticate` response header and error body to decide whether the user needs to authorize again. Don't blindly retry `401` responses. Check both credential validity and access to the requested resource.

## Rate limits and security

The upstream credential determines which [rate limits](/docs/apis/mcp-server/remote/rate-limits) apply. Interactive OAuth uses the separate MCP limit of 50 REST API requests per minute per user. Calls through `/direct` with a personal API token or a token issued by your token exchange application use standard REST API limits instead.

Sharing one upstream identity can concentrate traffic from many clients into the same quota. Apply gateway limits per authenticated user so one busy client cannot exhaust shared capacity.

One tool call can make multiple REST API requests. Tool discovery does not consume REST API quota.

When the REST API returns `429`, the MCP server returns a tool error without the HTTP status or `RateLimit-*` headers. Wait for the reset time in the error body before retrying. If the error omits the reset time, limit the number of retries and increase the delay between attempts.

Before rolling out the gateway:

- Use HTTPS for deployed gateway connections, protect and rotate signing keys and tokens, and exclude credentials from logs.
- Grant only the required API scopes and organization access. Use the read-only upstream route when writes are not needed. [Read-only routing](/docs/apis/mcp-server/remote/configuring-ai-tools#read-only-access-boundaries) does not remove write permissions from an API token or restrict an agent's other credentials.
- Configure approval policies for write tools using [tool annotations and access control](/docs/apis/mcp-server/tools#tool-annotations-and-access-control). Tool annotations alone do not enforce permissions.
- Keep tokens, sessions, cached definitions, and any cached tool results isolated according to user access. Remove access when an employee's authorization is revoked.
- Check your organization's [API IP allowlist requirements](/docs/apis/mcp-server/remote/configuring-ai-tools#organization-ip-allowlist-considerations). When using the hosted upstream, API calls originate from Buildkite's infrastructure, not the gateway's IP address.
- Record the authenticated gateway user, client name when available, upstream identity, tool name, and outcome for investigations. Do not log sensitive tool arguments or results by default.
