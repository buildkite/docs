# Workload identities API

The workload identities API lets you manage the workload identities that your Buildkite organization uses for [workload identity federation](/docs/apis/workload-identity-federation). A workload identity lets a trusted workload, such as a job running on a Buildkite agent, exchange an OpenID Connect (OIDC) token from its platform for a short-lived `bkwi_` API access token scoped to the resources and scopes that the workload identity allows.

> 📘 Required permissions
> These endpoints require an API access token scope:
> - List and get operations require the `read_workload_identities` [scope](/docs/apis/managing-api-tokens#token-scopes).
> - Create and update operations require the `write_workload_identities` scope.
> - Delete operations require the `delete_workload_identities` scope.
>
> A user's token also requires organization administrator access. A [workload identity](/docs/apis/workload-identity-federation) token instead requires **Workload identities** [resource access](/docs/apis/workload-identity-federation#choose-resource-access): **Selected** or **All** to list, get, update, or delete granted workload identities, and **All** to create new ones. A workload identity token cannot update its own workload identity.
>
> Workload identity federation must also be enabled for your Buildkite organization. Otherwise, every endpoint returns `404 Not Found`.

## Workload identity data model

Workload identity endpoints return objects with the following fields:

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>uuid</code></th>
    <td>UUID of the workload identity.</td>
  </tr>
  <tr>
    <th><code>url</code></th>
    <td>Canonical API URL of the workload identity.</td>
  </tr>
  <tr>
    <th><code>client_id</code></th>
    <td>Client ID that workloads send in <a href="/docs/apis/workload-identity-federation#exchange-an-oidc-token">token exchange requests</a>. The client ID isn't a secret.</td>
  </tr>
  <tr>
    <th><code>name</code></th>
    <td>Name of the workload identity.</td>
  </tr>
  <tr>
    <th><code>description</code></th>
    <td>Description of the workload identity.</td>
  </tr>
  <tr>
    <th><code>oidc_issuer</code></th>
    <td>Issuer URL that the OIDC token's <code>iss</code> claim must equal.</td>
  </tr>
  <tr>
    <th><code>oidc_audience</code></th>
    <td>Audience that the OIDC token's <code>aud</code> claim must contain.</td>
  </tr>
  <tr>
    <th><code>oidc_subject</code></th>
    <td>Pattern that the OIDC token's <code>sub</code> claim must match, where <code>*</code> matches any sequence of characters.</td>
  </tr>
  <tr>
    <th><code>oidc_claims</code></th>
    <td>Object of top-level claims and the exact values that they must have in the OIDC token. Learn more in <a href="/docs/apis/workload-identity-federation#lock-tokens-to-an-owner-with-claims">Lock tokens to an owner with claims</a>.</td>
  </tr>
  <tr>
    <th><code>oidc_claim_conditions</code></th>
    <td>CEL expression that the OIDC token's claims must satisfy. <code>null</code> when not set. Learn more in <a href="/docs/apis/workload-identity-federation#write-claim-conditions">Filter tokens with claim conditions</a>.</td>
  </tr>
  <tr>
    <th><code>jwks</code></th>
    <td>A <a href="https://datatracker.ietf.org/doc/html/rfc7517">JSON Web Key Set (JWKS)</a> HTTPS URL or inline JWKS JSON, as a string, that Buildkite uses instead of fetching the signing keys through OIDC discovery. <code>null</code> when not set.</td>
  </tr>
  <tr>
    <th><code>grantable_token_scopes</code></th>
    <td>Array of the maximum scopes that an API access token can have. A token exchange request can ask for any subset of these scopes.</td>
  </tr>
  <tr>
    <th><code>default_token_scopes</code></th>
    <td>Array of the scopes that an API access token gets when the token exchange request doesn't ask for any.</td>
  </tr>
  <tr>
    <th><code>max_token_ttl_seconds</code></th>
    <td>Longest lifetime, in seconds, that an API access token can have.</td>
  </tr>
  <tr>
    <th><code>allowed_ip_addresses</code></th>
    <td>Space-separated CIDR ranges that can use the API access tokens that the workload identity mints. Any IP address can use them when not set.</td>
  </tr>
  <tr>
    <th><code>allowed_token_exchange_ip_addresses</code></th>
    <td>Space-separated CIDR ranges that can make token exchange requests for the workload identity. Any IP address can make them when not set.</td>
  </tr>
  <tr>
    <th><code>resource_grants</code></th>
    <td>Array of resource access grants. Learn more in <a href="#workload-identity-data-model-resource-grants">Resource grants</a>.</td>
  </tr>
  <tr>
    <th><code>enabled</code></th>
    <td>Whether the workload identity accepts token exchange requests and allows its minted tokens to authenticate.</td>
  </tr>
  <tr>
    <th><code>created_at</code></th>
    <td>When the workload identity was created.</td>
  </tr>
  <tr>
    <th><code>updated_at</code></th>
    <td>When the workload identity was last updated.</td>
  </tr>
</tbody>
</table>

The API never returns API access tokens that the workload identity minted.

For example, this workload identity accepts OIDC tokens from jobs in one pipeline's builds of its `main` branch, running on Buildkite agents:

```json
{
  "uuid": "00000000-0000-4000-8000-000000000010",
  "url": "https://api.buildkite.com/v2/organizations/acme-inc/workload-identities/00000000-0000-4000-8000-000000000010",
  "client_id": "0123456789abcdef0123",
  "name": "Deploy pipeline",
  "description": "Jobs in the deploy pipeline on the main branch",
  "oidc_issuer": "https://agent.buildkite.com",
  "oidc_audience": "https://api.buildkite.com/v2/organizations/00000000-0000-4000-8000-000000000001",
  "oidc_subject": "organization:acme-inc:pipeline:deploy:ref:refs/heads/main:commit:*:step:*",
  "oidc_claims": {
    "organization_id": "00000000-0000-4000-8000-000000000001"
  },
  "oidc_claim_conditions": "claims.pipeline_id == \"00000000-0000-4000-8000-000000000002\"",
  "jwks": null,
  "grantable_token_scopes": ["read_builds", "write_builds"],
  "default_token_scopes": ["read_builds", "write_builds"],
  "max_token_ttl_seconds": 600,
  "allowed_ip_addresses": "192.0.2.0/24",
  "allowed_token_exchange_ip_addresses": "192.0.2.0/24",
  "resource_grants": [
    {
      "type": "pipeline",
      "access": "selected",
      "ids": ["00000000-0000-4000-8000-000000000002"]
    }
  ],
  "enabled": true,
  "created_at": "2026-11-01T10:00:00.000Z",
  "updated_at": "2026-11-01T10:00:00.000Z"
}
```

### Resource grants

The `resource_grants` array holds at most one object per resource type, with the following fields. An omitted type grants no access to that type, and an empty array grants no resource access. Organization administration scopes grant organization-wide access regardless of these grants.

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>type</code></th>
    <td>The resource type: <code>pipeline</code> for pipelines and their builds, jobs, artifacts, schedules, triggers, and rules; <code>team</code> for teams, their members, and their resource assignments; <code>cluster</code> for clusters and their queues, agent tokens, maintainers, cache registries, secrets, and agents; <code>suite</code> for Buildkite Test Engine test suites and their runs, tests, test plans, and workflows; <code>registry</code> for Buildkite Package Registries registries and their packages and registry tokens; or <code>workload_identity</code> for other workload identities in your Buildkite organization. A cluster grant never includes unclustered agents.</td>
  </tr>
  <tr>
    <th><code>access</code></th>
    <td><code>none</code> for no resources of this type, <code>selected</code> for the resources in <code>ids</code>, or <code>all</code> for every resource of this type in your Buildkite organization, including resources created later.</td>
  </tr>
  <tr>
    <th><code>ids</code></th>
    <td>UUIDs of between one and 10 resources in your Buildkite organization, matching <code>type</code>. The 10-UUID limit applies to each grant separately. Required when <code>access</code> is <code>selected</code>, and not allowed when <code>access</code> is <code>none</code> or <code>all</code>.</td>
  </tr>
</tbody>
</table>

These fields correspond to **Resource access** in the Buildkite interface. Learn more in [Choose resource access](/docs/apis/workload-identity-federation#choose-resource-access) and [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).

For example, include these fields when creating or updating a workload identity to allow read access to two selected pipelines, all teams, and one selected cluster and its agents:

```json
{
  "default_token_scopes": ["read_pipelines", "read_teams", "read_clusters", "read_agents"],
  "resource_grants": [
    {
      "type": "pipeline",
      "access": "selected",
      "ids": [
        "00000000-0000-4000-8000-000000000002",
        "00000000-0000-4000-8000-000000000003"
      ]
    },
    {
      "type": "team",
      "access": "all"
    },
    {
      "type": "cluster",
      "access": "selected",
      "ids": ["00000000-0000-4000-8000-000000000004"]
    }
  ]
}
```

Replace the example UUIDs with resources from your Buildkite organization. The team grant doesn't add access to pipelines outside the pipeline grant. Setting a grant's `access` to `none`, or omitting the grant, denies access to that resource type.

## List workload identities

Returns a cursor-paginated list of the workload identities in your Buildkite organization, ordered from newest to oldest.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/workload-identities"
```

The response contains [workload identity objects](#workload-identity-data-model) in `items`, and pagination URLs in `links` and the `Link` response header:

```json
{
  "items": [
    {
      "uuid": "00000000-0000-4000-8000-000000000010",
      "url": "https://api.buildkite.com/v2/organizations/acme-inc/workload-identities/00000000-0000-4000-8000-000000000010",
      "client_id": "0123456789abcdef0123",
      "name": "Deploy pipeline",
      "description": "Jobs in the deploy pipeline on the main branch",
      "oidc_issuer": "https://agent.buildkite.com",
      "oidc_audience": "https://api.buildkite.com/v2/organizations/00000000-0000-4000-8000-000000000001",
      "oidc_subject": "organization:acme-inc:pipeline:deploy:ref:refs/heads/main:commit:*:step:*",
      "oidc_claims": {
        "organization_id": "00000000-0000-4000-8000-000000000001"
      },
      "oidc_claim_conditions": "claims.pipeline_id == \"00000000-0000-4000-8000-000000000002\"",
      "jwks": null,
      "grantable_token_scopes": ["read_builds", "write_builds"],
      "default_token_scopes": ["read_builds", "write_builds"],
      "max_token_ttl_seconds": 600,
      "allowed_ip_addresses": "192.0.2.0/24",
      "allowed_token_exchange_ip_addresses": "192.0.2.0/24",
      "resource_grants": [
        {
          "type": "pipeline",
          "access": "selected",
          "ids": ["00000000-0000-4000-8000-000000000002"]
        }
      ],
      "enabled": true,
      "created_at": "2026-11-01T10:00:00.000Z",
      "updated_at": "2026-11-01T10:00:00.000Z"
    }
  ],
  "links": {
    "self": "https://api.buildkite.com/v2/organizations/acme-inc/workload-identities",
    "next": "https://api.buildkite.com/v2/organizations/acme-inc/workload-identities?after=CURSOR"
  }
}
```

Optional [query string parameters](/docs/apis/rest-api#query-string-parameters):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>per_page</code></th>
    <td>Number of results per page.<p class="Docs__api-param-eg"><em>Default:</em> <code>30</code></p><p class="Docs__api-param-eg"><em>Maximum:</em> <code>100</code></p></td>
  </tr>
  <tr>
    <th><code>after</code></th>
    <td>Return results after this cursor. Can't be used with <code>before</code>.</td>
  </tr>
  <tr>
    <th><code>before</code></th>
    <td>Return results before this cursor. Can't be used with <code>after</code>.</td>
  </tr>
</tbody>
</table>

Required scope: `read_workload_identities`

Success response: `200 OK`

Error response: `400 Bad Request` when the request has both `after` and `before`, an invalid cursor, or a `per_page` value below `1` or above `100`.

## Get a workload identity

Returns a [workload identity object](#workload-identity-data-model).

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X GET "https://api.buildkite.com/v2/organizations/{org.slug}/workload-identities/{uuid}"
```

Required scope: `read_workload_identities`

Success response: `200 OK`

Error response: `404 Not Found` when your Buildkite organization has no workload identity with this UUID.

## Create a workload identity

Creates a workload identity, and returns the new [workload identity object](#workload-identity-data-model), including its `client_id`.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -X POST "https://api.buildkite.com/v2/organizations/{org.slug}/workload-identities" \
  -d '{
    "name": "Deploy pipeline",
    "description": "Jobs in the deploy pipeline on the main branch",
    "oidc_issuer": "https://agent.buildkite.com",
    "oidc_audience": "https://api.buildkite.com/v2/organizations/00000000-0000-4000-8000-000000000001",
    "oidc_subject": "organization:acme-inc:pipeline:deploy:ref:refs/heads/main:commit:*:step:*",
    "oidc_claims": {
      "organization_id": "00000000-0000-4000-8000-000000000001"
    },
    "oidc_claim_conditions": "claims.pipeline_id == \"00000000-0000-4000-8000-000000000002\"",
    "default_token_scopes": ["read_builds", "write_builds"],
    "max_token_ttl_seconds": 600,
    "allowed_ip_addresses": "192.0.2.0/24",
    "allowed_token_exchange_ip_addresses": "192.0.2.0/24",
    "resource_grants": [
      {
        "type": "pipeline",
        "access": "selected",
        "ids": ["00000000-0000-4000-8000-000000000002"]
      }
    ]
  }'
```

Required [request body properties](/docs/apis/rest-api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>name</code></th>
    <td>Name of the workload identity.</td>
  </tr>
  <tr>
    <th><code>description</code></th>
    <td>Description of the workload identity.</td>
  </tr>
  <tr>
    <th><code>oidc_issuer</code></th>
    <td>Issuer URL that the OIDC token's <code>iss</code> claim must equal. Must be an HTTPS URL with no query or fragment. Unless <code>jwks</code> is set, Buildkite verifies that it can fetch signing keys from the issuer's OIDC discovery document before saving.<p class="Docs__api-param-eg"><em>Example:</em> <code>"https://agent.buildkite.com"</code></p></td>
  </tr>
  <tr>
    <th><code>oidc_audience</code></th>
    <td>Audience that the OIDC token's <code>aud</code> claim must contain. Use a value that's unique to your Buildkite organization. The API saves a workload identity without an audience, but Buildkite refuses its token exchange requests until it has one.</td>
  </tr>
  <tr>
    <th><code>oidc_subject</code></th>
    <td>Pattern that the OIDC token's <code>sub</code> claim must match. Only <code>*</code> is allowed as a wildcard (<code>?</code>, <code>{</code>, <code>}</code>, <code>[</code>, and <code>\</code> are rejected), and the pattern must contain at least one character other than <code>*</code> or whitespace.<p class="Docs__api-param-eg"><em>Example:</em> <code>"organization:acme-inc:pipeline:deploy:*"</code></p></td>
  </tr>
</tbody>
</table>

You must also provide `default_token_scopes`, `grantable_token_scopes`, or both, with at least one scope in `grantable_token_scopes` (or in `default_token_scopes` when `grantable_token_scopes` is omitted).

Optional [request body properties](/docs/apis/rest-api#request-body-properties):

<table class="responsive-table">
<tbody>
  <tr>
    <th><code>default_token_scopes</code></th>
    <td>Array of the scopes that an API access token gets when the token exchange request doesn't ask for any. Must be a subset of <code>grantable_token_scopes</code>. When you omit <code>grantable_token_scopes</code>, Buildkite sets <code>grantable_token_scopes</code> to match <code>default_token_scopes</code>.</td>
  </tr>
  <tr>
    <th><code>grantable_token_scopes</code></th>
    <td>Array of the maximum scopes that an API access token can have. Must include every scope in <code>default_token_scopes</code>. When you omit this field and send <code>default_token_scopes</code>, Buildkite sets it to match <code>default_token_scopes</code>.
      <p>The available scopes are <code>read_pipelines</code>, <code>write_pipelines</code>, <code>read_pipeline_templates</code>, <code>write_pipeline_templates</code>, <code>read_builds</code>, <code>write_builds</code>, <code>retry_builds</code>, <code>read_job_env</code>, <code>read_job_errors</code>, <code>read_build_logs</code>, <code>write_build_logs</code>, <code>read_artifacts</code>, <code>write_artifacts</code>, <code>read_organizations</code>, <code>write_organizations</code>, <code>read_organization_settings</code>, <code>write_organization_settings</code>, <code>read_organization_member_security_settings</code>, <code>read_organization_sso</code>, <code>read_organization_api_access_tokens</code>, <code>revoke_organization_api_access_tokens</code>, <code>read_teams</code>, <code>write_teams</code>, <code>read_agents</code>, <code>write_agents</code>, <code>read_clusters</code>, <code>write_clusters</code>, <code>read_rules</code>, <code>write_rules</code>, <code>read_portals</code>, <code>read_organization_repository_connections</code>, <code>read_user</code>, <code>read_api_request_logs</code>, <code>read_audit_events</code>, <code>read_organization_invitations</code>, <code>write_organization_invitations</code>, <code>read_notification_services</code>, <code>write_notification_services</code>, <code>read_suites</code>, <code>write_suites</code>, <code>read_test_plan</code>, <code>write_test_plan</code>, <code>read_test_pool</code>, <code>read_secrets_details</code>, <code>write_secrets</code>, <code>read_registries</code>, <code>write_registries</code>, <code>delete_registries</code>, <code>read_packages</code>, <code>write_packages</code>, <code>delete_packages</code>, <code>read_workload_identities</code>, <code>write_workload_identities</code>, and <code>delete_workload_identities</code>. Learn more in <a href="/docs/apis/workload-identity-federation/supported-endpoints">Supported APIs and scopes</a>.</p>
    </td>
  </tr>
  <tr>
    <th><code>oidc_claims</code></th>
    <td>Object of up to 10 top-level claims and the exact scalar values (or <code>{"equals": value}</code> predicates) that they must have in the OIDC token. Learn more in <a href="/docs/apis/workload-identity-federation#lock-tokens-to-an-owner-with-claims">Lock tokens to an owner with claims</a>. Workload identities for <a href="/docs/apis/workload-identity-federation/buildkite-agents">Buildkite agents</a> require <code>organization_id</code> or <code>organization_slug</code>, and workload identities for GitHub Actions (<code>https://token.actions.githubusercontent.com</code>) require <code>repository_id</code> or <code>repository_owner_id</code>.<p class="Docs__api-param-eg"><em>Example:</em> <code>{"organization_id": "00000000-0000-4000-8000-000000000001"}</code></p></td>
  </tr>
  <tr>
    <th><code>oidc_claim_conditions</code></th>
    <td>CEL expression of up to 4,096 bytes that the OIDC token's claims must satisfy. Learn more in <a href="/docs/apis/workload-identity-federation#write-claim-conditions">Filter tokens with claim conditions</a>.<p class="Docs__api-param-eg"><em>Example:</em> <code>"claims.build_branch == \"main\""</code></p></td>
  </tr>
  <tr>
    <th><code>jwks</code></th>
    <td>An HTTPS JWKS URL, or inline JWKS JSON as a string, for when Buildkite can't fetch the signing keys through OIDC discovery. Learn more in <a href="/docs/apis/workload-identity-federation#oidc-token-requirements">OIDC token requirements</a>.</td>
  </tr>
  <tr>
    <th><code>resource_grants</code></th>
    <td>Array of resource access grants. Learn more in <a href="#workload-identity-data-model-resource-grants">Resource grants</a>.<p class="Docs__api-param-eg"><em>Default:</em> <code>[]</code>, which grants no resource access</p></td>
  </tr>
  <tr>
    <th><code>max_token_ttl_seconds</code></th>
    <td>Longest lifetime, in seconds, that an API access token can have, from 30 to 3,600. A token also expires when the OIDC token that it was exchanged for expires.<p class="Docs__api-param-eg"><em>Default:</em> <code>1200</code></p></td>
  </tr>
  <tr>
    <th><code>allowed_ip_addresses</code></th>
    <td>Space-separated CIDR ranges that can use the API access tokens that the workload identity mints.<p class="Docs__api-param-eg"><em>Example:</em> <code>"192.0.2.0/24 198.51.100.12/32"</code></p></td>
  </tr>
  <tr>
    <th><code>allowed_token_exchange_ip_addresses</code></th>
    <td>Space-separated CIDR ranges that can make token exchange requests for the workload identity.<p class="Docs__api-param-eg"><em>Example:</em> <code>"192.0.2.0/24"</code></p></td>
  </tr>
  <tr>
    <th><code>enabled</code></th>
    <td>Whether the workload identity accepts token exchange requests.<p class="Docs__api-param-eg"><em>Default:</em> <code>true</code></p></td>
  </tr>
</tbody>
</table>

Required scope: `write_workload_identities`

A workload identity token also requires **All** **Workload identities** [resource access](/docs/apis/workload-identity-federation#choose-resource-access). It can create workload identities with broader scopes or resource access than its own token holds.

Success response: `201 Created`

Error responses: `403 Forbidden` when a workload identity token lacks **All** **Workload identities** access, or `422 Unprocessable Entity` when the request has an unknown field, a value of the wrong type, or settings that Buildkite rejects, such as reaching your organization's workload identity quota, an unreachable OIDC discovery endpoint, an unavailable scope, an invalid claim or claim condition, or a resource UUID from another Buildkite organization. The response message describes each problem.

## Update a workload identity

Updates the fields in the request body, and returns the updated [workload identity object](#workload-identity-data-model). Fields that the request leaves out keep their values. An array in the request, such as `grantable_token_scopes` or `resource_grants`, replaces the existing array.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -X PATCH "https://api.buildkite.com/v2/organizations/{org.slug}/workload-identities/{uuid}" \
  -d '{
    "resource_grants": [
      {
        "type": "pipeline",
        "access": "none"
      }
    ]
  }'
```

The request body accepts the same properties as [create a workload identity](#create-a-workload-identity), and all of them are optional. Sending `default_token_scopes` without `grantable_token_scopes` sets `grantable_token_scopes` to match `default_token_scopes`, replacing any extra grantable scopes. To keep `grantable_token_scopes` broader than the new defaults, pass both fields in the same request.

Set `enabled` to `false` to disable the workload identity: Buildkite stops accepting its token exchange requests, its active `bkwi_` tokens immediately stop authenticating, and background cleanup revokes them. Set `enabled` to `true` to accept token exchange requests again. Other changes apply only to new token exchanges. Active tokens keep the resource access, scopes, IP restrictions, and expiry they received when minted.

Required scope: `write_workload_identities`

Success response: `200 OK`

Error responses: `403 Forbidden` when a workload identity token tries to update its own workload identity, `404 Not Found` when your Buildkite organization has no accessible workload identity with this UUID, or `422 Unprocessable Entity` when the update is invalid. An invalid update changes nothing, including `enabled`.

## Delete a workload identity

Permanently deletes a workload identity and immediately revokes its active API access tokens. You can't undo this action.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  -X DELETE "https://api.buildkite.com/v2/organizations/{org.slug}/workload-identities/{uuid}"
```

Required scope: `delete_workload_identities`

Success response: `204 No Content`

Error response: `404 Not Found` when your Buildkite organization has no workload identity with this UUID.
