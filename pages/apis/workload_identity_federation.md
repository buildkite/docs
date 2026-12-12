# Workload identity federation

Calling Buildkite APIs from a CI job or cloud service usually means generating a static API access token, saving it in a secret store, and rotating it over time. _Workload identity federation_ removes that static secret. Instead, your job or service exchanges a short-lived [OpenID Connect (OIDC)](https://openid.net/developers/how-connect-works/) token from its platform for a short-lived [Buildkite API access token](/docs/apis/managing-api-tokens) prefixed with `bkwi_`.

> 📘 Private preview feature
> Workload identity federation is currently in private preview and is only available to Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan. To have it enabled for your Buildkite organization, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

Every _workload identity_ you configure has three parts:

- **Trust policy:** Defines _which_ workloads can get a token (for example, the `deploy` step on the `main` branch of one pipeline).
- **Resource access:** Limits _which_ resources the token can reach (such as specific pipelines or clusters).
- **Scopes:** Controls _what actions_ the token can run across the [Buildkite REST API](/docs/apis/rest-api), the [Buildkite GraphQL API](/docs/apis/graphql-api), and [Buildkite Package Registries](/docs/package-registries).

Choose workload identity federation when an external or CI workload calls Buildkite APIs as itself:

Method | Direction | When to use
------ | --------- | -----------
Workload identity federation | Workload to Buildkite APIs | A CI job or cloud service receives OIDC tokens from its platform and acts as itself.
[OAuth Token Exchange](/docs/apis/oauth-token-exchange) | Token service to Buildkite APIs | Your own token service signs JWT assertions with a private key to act on behalf of specific Buildkite users.
[OIDC in Buildkite Pipelines](/docs/pipelines/security/oidc) | Buildkite Pipelines job to cloud | A pipeline job authenticates outward to AWS, Azure, or another external service.
{: class="responsive-table"}

## How it works

After an organization administrator [creates a workload identity](#create-a-workload-identity), Buildkite checks the workload's OIDC token at exchange time and checks the `bkwi_` token's scopes and resource access on each API call:

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/how-it-works.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "how-it-works.png", width: 1800/2, height: 1054/2, alt: "Sequence diagram showing a workload requesting an OIDC token from its OIDC provider, exchanging it at the Buildkite token exchange endpoint for a short-lived bkwi_ token, and calling Buildkite APIs", class: "no-decoration" %>

1. The workload requests an OIDC token from its identity provider using the workload identity's audience.
1. The identity provider returns a signed OIDC token carrying claims about the workload (such as its pipeline or IAM role).
1. The workload sends the workload identity's client ID and the OIDC token to `https://buildkite.com/oauth/token`.
1. Buildkite verifies the OIDC token against the trust policy and returns a short-lived `bkwi_` token.
1. The workload sends an API request with `Authorization: Bearer bkwi_...`.
1. Buildkite checks the token's [resource access](#choose-resource-access) and scopes before returning the response. Changes appear in the [audit log](/docs/platform/audit-log) under the workload identity with the verified OIDC claims attached.

## Create a workload identity

Organization administrators can create workload identities in the Buildkite interface or through the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities). For step-by-step guides, see [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents) and [Working with the Buildkite Terraform provider](/docs/apis/workload-identity-federation/terraform).

1. Select **Settings** > [**Workload Identities**](https://buildkite.com/organizations/~/workload-identities) > **New Workload Identity**.
1. In **Details**, enter a **Name** and **Description**.
1. In **Trust Policy**, pick a **Provider** (**Buildkite Agents**, **AWS**, **GitHub Actions**, or **Custom**) to prefill defaults, then complete the match rules:
    * **OIDC issuer:** HTTPS URL in the token's `iss` claim.
    * **OIDC audience:** Value in the token's `aud` claim. Keep the generated default, which is unique to your Buildkite organization.
    * **OIDC subject:** Pattern matching the token's `sub` claim, replacing any placeholders and using `*` where values change per run.
    * **Claims** and **Claim conditions:** Pin tokens to your account and narrow which branches, steps, or roles match. See [Trust policy reference](#trust-policy-reference).

    **Note:** Keep **OIDC subject** as specific as possible, and narrow it with **Claims** and **Claim conditions** so unintended workloads cannot mint tokens.

1. In [**Resource access**](#choose-resource-access) (which defaults to **None**), select **Edit** for each resource type the workload needs, choose **None**, **Selected**, or **All**, and select **Done**.
1. In **Scopes**, select the fine-grained scopes for minted tokens. See [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).
1. In **Security**, set **Maximum token lifetime (seconds)** (defaults to `1200` seconds, or 20 minutes; up to `3600` seconds) and optional CIDR IP allowlists for token exchange requests and minted token API calls.
1. Select **Create Workload Identity**.

Copy the **Client ID**, **Token endpoint**, and **OIDC audience** from the **Details** tab. None of these values are secrets, so you can store them in CI variables or commit them to your repository. Each organization can create up to 100 workload identities by default; see [Limits](/docs/platform/limits).

## Exchange an OIDC token

Set `BUILDKITE_CLIENT_ID` and `BUILDKITE_AUDIENCE` from the workload identity's **Details** tab. At runtime, request an OIDC token from your platform, exchange it at `https://buildkite.com/oauth/token`, and send the returned `bkwi_` token in the `Authorization` header:

```bash
# 1. Request an OIDC token from your platform (for example, a Buildkite agent).
OIDC_TOKEN="$(buildkite-agent oidc request-token \
  --audience "$BUILDKITE_AUDIENCE")"

# 2. Exchange it for a short-lived Buildkite API access token.
BUILDKITE_API_TOKEN="$(curl -sSf https://buildkite.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$BUILDKITE_CLIENT_ID" \
  -d "client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer" \
  -d "client_assertion=$OIDC_TOKEN" | jq -r .access_token)"

# 3. Verify the minted token against the Buildkite REST API.
curl -sSf -H "Authorization: Bearer $BUILDKITE_API_TOKEN" \
  https://api.buildkite.com/v2/access-token
```

The exchange endpoint accepts these form parameters:

<!-- vale Buildkite.existence = NO -->

Parameter | Required | Description
--------- | -------- | -----------
`grant_type` | Yes | Must be `client_credentials`.
`client_id` | Yes | The workload identity's **Client ID**.
`client_assertion_type` | Yes | Must be `urn:ietf:params:oauth:client-assertion-type:jwt-bearer`.
`client_assertion` | Yes | Signed OIDC token from your identity provider.
`scope` | No | Space-separated subset of the workload identity's **Scopes** (defaults to all configured **Scopes**).
`expires_in` | No | Requested lifetime in seconds, up to **Maximum token lifetime (seconds)**.
{: class="responsive-table"}

<!-- vale Buildkite.existence = YES -->

The response returns the `bkwi_` token, its granted scopes, and its `expires_in` lifetime in seconds (here `299`, capped by the five-minute agent OIDC token):

```json
{
  "access_token": "bkwi_...",
  "token_type": "Bearer",
  "expires_in": 299,
  "scope": "read_builds"
}
```

The same token works across the Buildkite REST API, the Buildkite GraphQL API (without needing the `graphql` scope), and `packages.buildkite.com`.

<a id="exchange-an-oidc-token-token-lifetime"></a>

<a id="exchange-an-oidc-token-get-a-new-oidc-token-for-each-exchange"></a>

<a id="exchange-an-oidc-token-rate-limit"></a>

### Token lifetime and renewal

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/token-lifetime.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "token-lifetime.png", width: 1988/2, height: 1446/2, alt: "Sequence diagram showing a workload exchanging a fresh OIDC token promptly, reusing the cached bkwi_ token across API calls, and requesting a new OIDC token with a new jti when renewing or retrying", class: "no-decoration" %>

- **Cache and reuse the `bkwi_` token:** A `bkwi_` token expires at the earliest of the OIDC token's expiration (`exp`) claim, **Maximum token lifetime (seconds)**, or `expires_in`. Exchange the OIDC token promptly, then reuse the `bkwi_` token across API calls until shortly before expiry.
- **Request a fresh OIDC token on every exchange:** OIDC tokens with a JWT ID (`jti`) claim, such as Buildkite agent and AWS STS tokens, can be exchanged only once. Always request a new OIDC token before renewing or retrying.
- **Rate limit:** Each workload identity allows 50 token exchanges per minute by default (a [service quota](/docs/platform/limits) shown on the **Details** tab). Above the limit, `/oauth/token` returns `429 Too Many Requests` with the seconds until reset in `RateLimit-WorkloadIdentityTokenExchange-Reset`.

## Trust policy reference

Use the details below when configuring provider presets, exact claim matching, claim conditions, or custom OIDC issuers.

<a id="lock-tokens-to-an-owner-with-claims"></a>

### Provider presets and owner claims

Multi-tenant platforms sign OIDC tokens for every customer from a single issuer URL, so Buildkite requires an owner claim in **Claims** for shared issuers:

- **Buildkite Agents (`https://agent.buildkite.com`):** Requires `organization_id` or `organization_slug` in **Claims** (for example, `{"organization_id": "00000000-0000-4000-8000-000000000001"}`), with an **OIDC subject** such as `organization:acme-inc:pipeline:deploy:ref:refs/heads/main:commit:*:step:*`. See [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents).
- **GitHub Actions (`https://token.actions.githubusercontent.com`):** Requires `repository_id` or `repository_owner_id` in **Claims** (for example, `{"repository_owner_id": "12345678"}` from [GitHub Actions OIDC claims](https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/about-security-hardening-with-openid-connect#understanding-the-oidc-token)), with an **OIDC subject** such as `repo:acme-inc/app:ref:refs/heads/main`.
- **AWS (account outbound OIDC issuer URL):** Enable [IAM outbound identity federation](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_outbound_getting_started.html) and request tokens with [`sts:GetWebIdentityToken`](https://docs.aws.amazon.com/STS/latest/APIReference/API_GetWebIdentityToken.html) on a regional STS endpoint (`https://sts.<region>.amazonaws.com`). Leave **Claims** empty (`{}`), match the IAM role ARN in **OIDC subject** (such as `arn:aws:iam::123456789012:role/deploy`), and check nested `https://sts.amazonaws.com/` claims in **Claim conditions**.
- **Custom (your issuer's HTTPS URL):** Optionally match up to 10 top-level claims in **Claims**, alongside your issuer's `sub` pattern.

Prefer immutable IDs (such as `organization_id` or `repository_id`) over slugs or names, which can change or be reused. **Claims** checks up to 10 top-level scalar claims and matches JSON types strictly (`"42"` doesn't match `42`).

<a id="write-claim-conditions"></a>

### Claim conditions

**Claim conditions** evaluates a [Common Expression Language (CEL)](https://cel.dev/) expression against `claims` and mints a token only when the expression returns `true`:

```text
claims.pipeline_id in ["00000000-0000-4000-8000-000000000002",
                       "00000000-0000-4000-8000-000000000003"]
  && claims.build_branch.startsWith("release/")
  && claims.build_branch != "release/legacy"
```

Check | Expression
----- | ----------
Match one of several values | `claims.step_key in ["deploy-staging", "deploy-production"]`
Match a prefix or regular expression | `claims.build_branch.startsWith("release/")` or `claims.build_branch.matches("^release/v[0-9]+$")`
Guard an optional claim | `has(claims.build_tag) && claims.build_tag.startsWith("v")`
Read an optional claim with a fallback | `claims.?step_key.orValue("") == "deploy"`
Read a nested claim | `claims["https://sts.amazonaws.com/"].aws_account == "123456789012"`
{: class="responsive-table"}

Guard optional claims with `has()` or `claims.?name` so missing claims don't fail evaluation. Expressions can be up to 4,096 bytes and support standard CEL operators, optional helpers (such as `orValue()`), string and number helpers (such as `startsWith()` and `matches()`), type conversions, and `timestamp()` or `duration()` methods. List macros such as `all()` and `exists()` aren't supported.

<a id="oidc-token-requirements"></a>

### OIDC token and signing key rules

Incoming OIDC tokens must:

- Match **OIDC issuer** character-for-character (including any trailing `/`), contain **OIDC audience**, and match the full **OIDC subject** pattern (`*` is the only supported wildcard)
- Carry an RSA (`RS*`, `PS*`) or ECDSA (`ES*`) signature using SHA-256, SHA-384, or SHA-512 (such as `RS256` or `ES384`) that verifies against the issuer's OIDC discovery keys or **JWKS override**
- Be unexpired, with issued-at (`iat`) and not-before (`nbf`) claims at most 60 seconds in the future and a total lifetime (`exp - iat`) of one hour (`3600` seconds) or less

Buildkite caches discovered [JSON Web Key Set (JWKS)](https://datatracker.ietf.org/doc/html/rfc7517) keys for up to one hour and refreshes automatically when an unknown key ID (`kid`) arrives. Under **Advanced settings**, set **JWKS override** to an HTTPS URL when the issuer doesn't publish OIDC discovery, or inline JWKS JSON when Buildkite cannot reach the issuer (update inline keys before rotating them, as they don't refresh automatically).

<a id="choose-pipeline-access"></a>

## Choose resource access

Each row in **Resource access** grants **None** (the default), **Selected** (up to 10 resources), or **All** (every current and future resource of that type in your Buildkite organization):

- **Pipelines:** Pipelines in Buildkite Pipelines, including their builds and artifacts.
- **Teams:** Teams, read-only member lists, and resource assignments.
- **Clusters:** Clusters and their resources, such as queues, agent tokens, and secrets.
- **Test suites:** [Buildkite Test Engine](/docs/pipelines/configure/tests) test suites, runs, and workflows.
- **Package registries:** [Buildkite Package Registries](/docs/package-registries) registries, packages, and registry tokens.
- **Workload identities:** Other workload identities in your Buildkite organization.

> 🚧 High-privilege scopes and grants
> Organization administration scopes (such as `write_organization_settings` or `read_audit_events`) apply across your whole Buildkite organization regardless of **Resource access**. Granting **All** on **Workload identities** with `write_workload_identities` also lets a workload create identities with broader access than its own token. Grant both only to administrative workloads. See [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).

Minted tokens keep the resource access and scopes configured when they were issued. Select **Disable** or **Delete** on the workload identity to stop active tokens immediately.

## Troubleshooting

Token exchange errors come from the OIDC token or trust policy, while `403`, `404`, and `null` API responses come from the `bkwi_` token's scopes or resource access.

<a id="troubleshooting-find-why-a-token-exchange-failed"></a>

### Inspect a rejected OIDC token

Token exchange failures return [RFC 6749](https://datatracker.ietf.org/doc/html/rfc6749#section-5.2) errors (`invalid_client`, `invalid_request`, or `invalid_scope`). Omit `-f` from `curl` (`curl -sS`) to read the response body. When `error_description` is omitted on `invalid_client`, decode the OIDC header and payload inside your workload without printing the raw token:

```bash
echo "$OIDC_TOKEN" | jq -R 'split(".")[0,1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson'
```

Check for these causes:

- **Identity or network rejection:** Wrong **Client ID**, disabled workload identity, blocked caller IP address, or signature mismatch against the issuer's keys.
- **Claim or pattern mismatch:** Trailing `/` difference on `iss`, wrong `aud`, `sub` not matching the full **OIDC subject** pattern, JSON type mismatch in **Claims**, or an unguarded optional claim in **Claim conditions**.
- **Lifetime or replay:** OIDC lifetime (`exp - iat`) over one hour, or a reused `jti` on retry.

### Fix 403, 404, and null API responses

Missing a required scope returns `403 Forbidden` on REST or a GraphQL scope error. Having the scope without **Resource access** returns `404 Not Found` on REST and `null` on GraphQL. Add the missing scope or resource grant on the workload identity, then mint a new token.

## Next steps

- [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints): Check which scopes and resource grants each product area needs.
- [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents): Call Buildkite APIs from a Buildkite Pipelines step.
- [Working with the Buildkite Terraform provider](/docs/apis/workload-identity-federation/terraform): Run `terraform plan` and `terraform apply` with short-lived tokens.
