# Workload identity federation

_Workload identity federation_ lets a workload call Buildkite APIs without a stored API access token. The workload exchanges an [OpenID Connect (OIDC)](https://openid.net/developers/how-connect-works/) token from your identity provider for a short-lived [Buildkite API access token](/docs/apis/managing-api-tokens). There's no secret to create, store, rotate, or leak.

> 📘 Private preview feature
> Workload identity federation is currently in private preview and is only available to Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan. To have it enabled for your Buildkite organization, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

Access is denied by default. An administrator creates a _workload identity_, which defines which OIDC tokens Buildkite trusts and which resources and scopes minted tokens can reach.

Use workload identity federation when your workload gets OIDC tokens from an identity provider. Use [OAuth Token Exchange](/docs/apis/oauth-token-exchange) when your own service signs assertions with a private key to act on behalf of a specific user. To use Buildkite agent OIDC tokens to access external cloud services, see [OIDC in Buildkite Pipelines](/docs/pipelines/security/oidc).

## How it works

An administrator [creates a workload identity](#create-a-workload-identity) before the workload connects. Each token exchange then works as follows:

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/how-it-works.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "how-it-works.png", width: 1800/2, height: 1054/2, alt: "Sequence diagram showing a workload requesting an OIDC token from its OIDC provider, exchanging it at the Buildkite token exchange endpoint for a short-lived bkwi_ token, and calling Buildkite APIs", class: "no-decoration" %>

1. The workload requests an OIDC token from its identity provider using the audience configured on the workload identity.
1. The identity provider returns a signed OIDC token containing claims about the workload.
1. The workload sends the workload identity's client ID and the OIDC token to the Buildkite token exchange endpoint.
1. Buildkite verifies the token against the workload identity's trust policy and returns a short-lived API access token. The access token acts as the workload identity, not as a person.
1. The workload calls Buildkite APIs with the access token.
1. Buildkite checks the token's [resource access](#choose-resource-access) and scopes before returning the response.

Actions performed with the access token appear in the [audit log](/docs/platform/audit-log) under the workload identity with the verified OIDC claims attached.

## Create a workload identity

You need to be a Buildkite organization administrator to create a workload identity:

1. Select **Settings** > [**Workload Identities**](https://buildkite.com/organizations/~/workload-identities) > **New Workload Identity**.
1. In **Details**, enter a **Name** and **Description**.
1. In **Trust Policy**, describe the OIDC tokens that Buildkite trusts:
    * **Provider:** Select **Buildkite Agents**, **AWS**, **GitHub Actions**, or **Custom**.
    * **OIDC issuer:** The token's `iss` claim.
    * **OIDC audience:** The token's `aud` claim. Keep the default, which is unique to your Buildkite organization.
    * **OIDC subject:** Pattern matching the token's `sub` claim, with `*` wildcards.
    * **Claims** (optional): Exact claim values that pin tokens to an account. Learn more in [Lock tokens to an owner with claims](#lock-tokens-to-an-owner-with-claims).
    * **Claim conditions** (optional): CEL conditions for more complex claim checks. Learn more in [Write claim conditions](#write-claim-conditions).
    * **JWKS override** (optional, under **Advanced settings**): A [JSON Web Key Set (JWKS)](https://datatracker.ietf.org/doc/html/rfc7517) URL or inline JWKS JSON when the issuer doesn't support OIDC discovery.

    **Note:** Keep **OIDC subject** as specific as possible, and narrow it further with **Claims** and **Claim conditions** so unintended workloads cannot mint tokens for your Buildkite organization.

1. In **Resource access**, select the resources that you want the workload to access. By default, none of the resources have access. Learn more in [Choose resource access](#choose-resource-access).
1. In **Scopes**, select the [API scopes](/docs/apis/managing-api-tokens#token-scopes) that minted tokens receive. By default, workload tokens have no scopes.
1. In **Security**, set **Maximum token lifetime (seconds)** (defaults to 1,200 seconds, or 20 minutes; up to 3,600 seconds) and optional IP allowlists for token exchange and API requests.
1. Select **Create Workload Identity**.

The **Details** tab shows the **Client ID**, **Token endpoint**, and **OIDC audience** needed to [exchange an OIDC token](#exchange-an-oidc-token). These values aren't secrets, so you can store them in CI variables or commit them to your repository.

You can also create and manage workload identities with the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities). Each Buildkite organization can create up to 100 workload identities by default; see [Limits](/docs/platform/limits). For setup guides, see [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents) and [Working with the Buildkite Terraform provider](/docs/apis/workload-identity-federation/terraform).

<a id="lock-tokens-to-an-owner-with-claims"></a>

## Lock tokens to an owner with claims

Multi-tenant platforms sign OIDC tokens for every customer from a single issuer URL, so checking the issuer alone isn't enough. Use **Claims** to lock a workload identity down to as granular a boundary as possible using exact equality matches.

For example, in Buildkite Pipelines, lock tokens down to `organization_id` or `organization_slug` at a minimum, and narrow further to a specific `cluster_id` or `pipeline_id` when only one cluster or pipeline needs access:

```json
{
  "organization_id": "00000000-0000-4000-8000-000000000001",
  "pipeline_id": "00000000-0000-4000-8000-000000000002"
}
```

For GitHub Actions (`https://token.actions.githubusercontent.com`), lock tokens down to `repository_id` or `repository_owner_id`. Prefer immutable IDs over slugs or names, which can change or be reused.

**Claims** accepts up to 10 top-level claims and checks exact equality, including JSON type (`"42"` doesn't match `42`).

<a id="write-claim-conditions"></a>

## Write claim conditions

For more complex checks where equality matching isn't enough, such as allowing only specific steps or branch prefixes to mint tokens, use a [Common Expression Language (CEL)](https://cel.dev/) expression in **Claim conditions**. Buildkite reads the token's payload into `claims` and mints a token only when the expression returns `true`.

For example, this condition accepts tokens only from two pipelines on `release/` branches, excluding `release/legacy`:

```text
claims.pipeline_id in ["00000000-0000-4000-8000-000000000002",
                       "00000000-0000-4000-8000-000000000003"]
  && claims.build_branch.startsWith("release/")
  && claims.build_branch != "release/legacy"
```

Check | Expression
----- | ----------
Allow specific steps | `claims.step_key in ["deploy-staging", "deploy-production"]`
Match a prefix or regular expression | `claims.build_branch.startsWith("release/")` or `claims.build_branch.matches("^release/v[0-9]+$")`
Check an optional claim | `has(claims.build_tag) && claims.build_tag.startsWith("v")`
Read a nested claim | `claims["https://sts.amazonaws.com/"].aws_account == "123456789012"`

Guard optional claims with `has()` or `claims.?name` so missing claims don't fail evaluation. Expressions can be up to 4,096 bytes and support CEL comparison, boolean, and `in` operators, optional helpers (`value()`, `orValue()`, `hasValue()`), string and number helpers (`size()`, `startsWith()`, `endsWith()`, `contains()`, `matches()`, `lowerAscii()`, `upperAscii()`, `split()`, `trim()`, `substring()`, `max()`, `min()`), type conversions, and `timestamp()` or `duration()` methods. List macros (`all()`, `exists()`, `map()`, `filter()`) aren't supported.

<a id="choose-pipeline-access"></a>

<a id="choose-resource-access"></a>

## Choose resource access

**Resource access** lets administrators restrict a workload identity to specific resources, such as individual pipelines, working alongside its configured scopes:

- **Pipelines:** Pipelines in Buildkite Pipelines, including builds, jobs, logs, artifacts, schedules, triggers, and rules.
- **Teams:** Teams, their members, and their resource assignments.
- **Clusters:** Clusters and their queues, agent tokens, maintainers, cache registries, secrets, and connected agents.
- **Test suites:** [Buildkite Test Engine](/docs/pipelines/configure/tests) test suites, runs, tests, test plans, and workflows.
- **Package registries:** [Buildkite Package Registries](/docs/package-registries) registries, packages, and registry tokens.
- **Workload identities:** Other workload identities in your Buildkite organization.

> 🚧 Organization-wide scopes
> Organization administration scopes (`read_organizations`, `write_organization_settings`, `write_organization_invitations`, `read_audit_events`, and related scopes) apply across your whole Buildkite organization regardless of **Resource access**. Granting **All** on **Workload identities** with `write_workload_identities` also lets a workload create identities with broader access than its own token. Grant both only to administrative workloads. See [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).

Minted tokens keep the resource access and scopes configured when they were issued. Select **Disable** or **Delete** on the workload identity to stop active tokens immediately.

## Exchange an OIDC token

Exchanging an OIDC token for a workload token requires the workload identity's **Client ID** and the OIDC token itself. Call the Buildkite OAuth token endpoint (`https://buildkite.com/oauth/token`) with the `client_credentials` grant type and `client_id`:

```bash
curl https://buildkite.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$BUILDKITE_CLIENT_ID" \
  -d "client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer" \
  -d "client_assertion=$OIDC_TOKEN"
```

<!-- vale Buildkite.existence = NO -->

Parameter | Required | Description
--------- | -------- | -----------
`grant_type` | Yes | Must be `client_credentials`.
`client_id` | Yes | The workload identity's **Client ID**.
`client_assertion_type` | Yes | Must be `urn:ietf:params:oauth:client-assertion-type:jwt-bearer`.
`client_assertion` | Yes | Signed OIDC token from your identity provider.
`scope` | No | Space-separated subset of **Scopes** (or extra scopes enabled under **Grantable scopes**).
`expires_in` | No | Requested lifetime in seconds, up to **Maximum token lifetime (seconds)**.

<!-- vale Buildkite.existence = YES -->

The response returns a `bkwi_` token, its granted scopes, and its `expires_in` lifetime in seconds:

```json
{
  "access_token": "bkwi_...",
  "token_type": "Bearer",
  "expires_in": 299,
  "scope": "read_builds"
}
```

Pass the `bkwi_` token in `Authorization: Bearer <token>` when calling the Buildkite REST API, the Buildkite GraphQL API (without needing the `graphql` scope), or `packages.buildkite.com`.

<a id="oidc-token-requirements"></a>

## OIDC token and signing key rules

Incoming OIDC tokens must:

- Match **OIDC issuer** exactly (including any trailing `/`), contain **OIDC audience**, and match the full **OIDC subject** pattern (`*` is the only supported wildcard)
- Carry an `RS256`, `RS384`, `RS512`, `PS256`, `PS384`, `PS512`, `ES256`, `ES384`, or `ES512` signature
- Be unexpired (`iat` and `nbf` at most 60 seconds in the future) with a total lifetime (`exp - iat`) of one hour (`3600` seconds) or less

Buildkite discovers the issuer's signing keys, caches the JWKS, and refreshes it automatically when keys rotate. If the JWKS cannot be discovered from the issuer, add a direct HTTPS JWKS endpoint or inline JWKS JSON in **JWKS override** under **Advanced settings**.

<a id="exchange-an-oidc-token-token-lifetime"></a>

<a id="exchange-an-oidc-token-get-a-new-oidc-token-for-each-exchange"></a>

<a id="exchange-an-oidc-token-rate-limit"></a>

## Token lifetime, renewal, and rate limits

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/token-lifetime.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "token-lifetime.png", width: 1988/2, height: 1446/2, alt: "Sequence diagram showing a workload exchanging a fresh OIDC token promptly, reusing the cached bkwi_ token across API calls, and requesting a new OIDC token with a new jti when renewing or retrying", class: "no-decoration" %>

- **Cache and reuse the `bkwi_` token:** A `bkwi_` token expires at the earliest of the OIDC token's `exp` claim, **Maximum token lifetime (seconds)**, or `expires_in`. Exchange the OIDC token promptly, then reuse the `bkwi_` token across API calls until shortly before expiry.
- **Request a fresh OIDC token on every exchange:** OIDC tokens with a `jti` claim (including Buildkite agent, GitHub Actions, and AWS STS tokens) can be exchanged only once. Always request a new OIDC token before renewing or retrying.
- **Rate limit:** Each workload identity allows 50 token exchanges per minute by default (a [service quota](/docs/platform/limits) shown on the **Details** tab). Above the limit, `/oauth/token` returns `429 Too Many Requests` with `RateLimit-WorkloadIdentityTokenExchange-Reset`.

<a id="troubleshooting"></a>

<a id="troubleshooting-find-why-a-token-exchange-failed"></a>

## Troubleshooting token exchange errors

Token exchange failures return [RFC 6749](https://datatracker.ietf.org/doc/html/rfc6749#section-5.2) errors (`invalid_client`, `invalid_request`, or `invalid_scope`). When `error_description` is omitted on `invalid_client`, decode the OIDC header and payload inside your workload without printing the raw token:

```bash
echo "$OIDC_TOKEN" | jq -R 'split(".")[0,1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson'
```

Check for a trailing `/` mismatch on `iss`, a `sub` string not covered by `*` in **OIDC subject**, a JSON type mismatch in **Claims**, an unguarded optional claim in **Claim conditions**, an OIDC lifetime over one hour, or a reused `jti` on retry.

## Troubleshooting unexpected API responses

Missing a required scope returns `403 Forbidden` on REST or a GraphQL scope error. Having the scope without **Resource access** returns `404 Not Found` on REST and `null` on GraphQL. Add the resource in **Resource access**, then mint a new token.
