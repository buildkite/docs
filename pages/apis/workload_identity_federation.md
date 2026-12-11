# Workload identity federation

_Workload identity federation_ lets automated workloads call the [Buildkite REST API](/docs/apis/rest-api), the [Buildkite GraphQL API](/docs/apis/graphql-api), and [Buildkite Package Registries](/docs/package-registries) without storing long-lived credentials. Each workload exchanges a short-lived [OpenID Connect (OIDC)](https://openid.net/developers/how-connect-works/) token from its platform for a short-lived [Buildkite API access token](/docs/apis/managing-api-tokens) (`bkwi_`).

> 📘 Private preview feature
> Workload identity federation is currently in private preview and is only available to Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan. To have it enabled for your Buildkite organization, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

An organization administrator creates a _workload identity_ with a trust policy, resource access, and scopes. Until you grant access to specific resources and scopes, minted tokens cannot reach anything in your Buildkite organization.

Choose the authentication method that matches how your workload signs tokens and where it sends requests:

Method | Token signer | Direction | When to use
------ | ------------ | --------- | -----------
Workload identity federation | Your workload's OIDC provider | External workload to Buildkite APIs | A job or service already receives OIDC tokens and acts as itself.
[OAuth Token Exchange](/docs/apis/oauth-token-exchange) | Your own token service (private key) | External service to Buildkite APIs | Your service signs JWT assertions to act on behalf of specific Buildkite users.
[OIDC in Buildkite Pipelines](/docs/pipelines/security/oidc) | Buildkite (`https://agent.buildkite.com`) | Buildkite Pipelines job to external service | A pipeline job authenticates to AWS, Azure, or another external cloud service.
{: class="responsive-table"}

## How it works

After an administrator [creates a workload identity](#create-a-workload-identity), Buildkite verifies both the OIDC token at exchange time and the `bkwi_` token on each API request:

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/how-it-works.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "how-it-works.png", width: 1800/2, height: 1054/2, alt: "Sequence diagram showing a workload requesting an OIDC token from its OIDC provider, exchanging it at the Buildkite token exchange endpoint for a short-lived bkwi_ token, and calling Buildkite APIs", class: "no-decoration" %>

1. The workload requests an OIDC token from its platform's identity provider, passing the audience configured on the workload identity.
1. The identity provider returns a signed OIDC token containing claims about the workload, such as its repository, pipeline, branch, or IAM role.
1. The workload sends the workload identity's client ID and the OIDC token to `https://buildkite.com/oauth/token`.
1. Buildkite verifies the signature, timestamps, and trust policy, then returns a short-lived `bkwi_` token. The token acts as the workload identity, not as a user.
1. The workload calls Buildkite APIs with `Authorization: Bearer bkwi_...`, and Buildkite checks the token's scopes and [resource access](#choose-resource-access).

API changes made with a `bkwi_` token appear in the [audit log](/docs/platform/audit-log) with the workload identity as the actor, `api_auth_type` set to `"workload_identity"`, and the verified OIDC claims from the exchanged token. You can trace each change back to the repository, pipeline, branch, or run that made it.

## Create a workload identity

You must be a Buildkite organization administrator, or hold a workload identity token with **All** workload identity access and `write_workload_identities`, to create a workload identity. You can configure workload identities in the Buildkite interface or through the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities). For setup recipes, see [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents), [Working with AWS](/docs/apis/workload-identity-federation/aws), and [Working with Terraform](/docs/apis/workload-identity-federation/terraform).

To create a workload identity in the Buildkite interface:

1. Select **Settings** > [**Workload Identities**](https://buildkite.com/organizations/~/workload-identities) > **New Workload Identity**.
1. In **Details**, enter a **Name** and **Description**.
1. In **Trust Policy**, specify which OIDC tokens Buildkite accepts:
    * **Provider:** Select **Buildkite Agents**, **AWS**, **GitHub Actions**, or **Custom** to prefill provider defaults.
    * **OIDC issuer:** The exact HTTPS URL in the token's `iss` claim.
    * **OIDC audience:** The value that the token's `aud` claim must contain. Keep the generated default, which is unique to your Buildkite organization.
    * **OIDC subject:** A pattern matching the token's `sub` claim, using `*` only where values change between runs.
    * **Claims** (optional, required for shared issuers): Exact top-level claim values that lock tokens to your account.
    * **Claim conditions** (optional): A Common Expression Language (CEL) expression for multi-value, prefix, optional, or nested claim checks.
    * **JWKS override** (optional, under **Advanced settings**): An HTTPS [JSON Web Key Set (JWKS)](https://datatracker.ietf.org/doc/html/rfc7517) URL or inline JWKS JSON when the issuer doesn't publish keys through OIDC discovery.

    **Note:** A broad trust policy lets unintended workloads mint tokens for your Buildkite organization. Keep **OIDC subject** as specific as possible, and narrow it further with **Claims** and **Claim conditions**.

1. In **Resource access**, select **Edit** for each resource type the workload needs, choose **None**, **Selected**, or **All**, and select **Done**.
1. In **Scopes**, select the [API scopes](/docs/apis/managing-api-tokens#token-scopes) that minted tokens receive.
1. In **Security**, configure token lifetime and optional network restrictions:
    * **Maximum token lifetime (seconds):** From 30 to 3,600 seconds (one hour). New workload identities default to 1,200 seconds (20 minutes).
    * **Allowed IPs for token exchange requests** (optional, recommended): Space-separated CIDR ranges allowed to call `/oauth/token` for this identity.
    * **Allowed IPs for minted token usage** (optional, recommended): Space-separated CIDR ranges allowed to call Buildkite APIs with minted tokens.

1. Select **Create Workload Identity**.

The **Details** tab shows the **Client ID**, **Token endpoint**, and **OIDC audience** for your workload, along with the **Rate limit** and **Active tokens** count. None of these configuration values are secrets, so you can store them in CI variables or commit them to your repository.

Each workload identity trusts one issuer and one audience. Create a separate identity for each platform your workloads run on. A Buildkite organization can create up to 100 workload identities by default; see [Limits](/docs/platform/limits).

## Exchange an OIDC token

At runtime, the workload requests an OIDC token from its platform, exchanges it at `https://buildkite.com/oauth/token`, and sends the returned `bkwi_` token in the `Authorization` header:

```bash
# 1. Request an OIDC token from the workload's platform (for example, a Buildkite agent).
OIDC_TOKEN="$(buildkite-agent oidc request-token \
  --audience "$BUILDKITE_AUDIENCE")"

# 2. Exchange the OIDC token for a short-lived Buildkite API access token.
BUILDKITE_API_TOKEN="$(curl -sSf https://buildkite.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$BUILDKITE_CLIENT_ID" \
  -d "client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer" \
  -d "client_assertion=$OIDC_TOKEN" | jq -r .access_token)"

# 3. Call the Buildkite REST or GraphQL API with the minted token.
curl -sSf -H "Authorization: Bearer $BUILDKITE_API_TOKEN" \
  https://api.buildkite.com/v2/organizations/acme-inc/builds
```

<!-- vale Buildkite.existence = NO -->

Parameter | Required | Description
--------- | -------- | -----------
`grant_type` | Yes | Must be `client_credentials`.
`client_id` | Yes | The workload identity's **Client ID**.
`client_assertion_type` | Yes | Must be `urn:ietf:params:oauth:client-assertion-type:jwt-bearer`.
`client_assertion` | Yes | The signed OIDC token from the workload's identity provider.
`scope` | No | Space-separated scopes for this token, instead of the workload identity's configured **Scopes**. By default, callers can request any subset of **Scopes**. To allow extra scopes on demand, expand **Grantable scopes** on the workload identity and add them there.
`expires_in` | No | Requested token lifetime in seconds, up to **Maximum token lifetime (seconds)**.
{: class="responsive-table"}

<!-- vale Buildkite.existence = YES -->

A successful exchange returns the `bkwi_` token, its granted scopes, and its remaining lifetime in seconds:

```json
{
  "access_token": "bkwi_...",
  "token_type": "Bearer",
  "expires_in": 299,
  "scope": "read_builds"
}
```

The token works only for your Buildkite organization across the Buildkite REST API, the Buildkite GraphQL API (without needing the `graphql` scope), and `packages.buildkite.com`.

<a id="exchange-an-oidc-token-token-lifetime"></a>

<a id="exchange-an-oidc-token-get-a-new-oidc-token-for-each-exchange"></a>

<a id="exchange-an-oidc-token-rate-limit"></a>

### Token lifetime, renewal, and rate limits

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/token-lifetime.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "token-lifetime.png", width: 1988/2, height: 1446/2, alt: "Sequence diagram showing a workload exchanging a fresh OIDC token promptly, reusing the cached bkwi_ token across API calls, and requesting a new OIDC token with a new jti when renewing or retrying", class: "no-decoration" %>

Follow three operational rules in client code:

- **Exchange promptly and cache the `bkwi_` token:** A `bkwi_` token never outlives the OIDC token it came from. Its lifetime is the earliest of the OIDC token's `exp` claim, **Maximum token lifetime (seconds)**, and any requested `expires_in` value. Exchange the OIDC token right after requesting it, then reuse the `bkwi_` token across API requests until shortly before expiry.
- **Request a new OIDC token for every exchange:** When an OIDC token has a `jti` (JWT ID) claim, as Buildkite agent, GitHub Actions, and AWS STS tokens do, the workload identity accepts that `jti` only once until the OIDC token expires. Reusing the same OIDC token, including on a retry after a network error, fails with `invalid_client`. Always request a fresh OIDC token before exchanging again. OIDC tokens without a `jti` claim can be exchanged more than once until they expire.
- **Stay within the exchange rate limit:** By default, Buildkite allows up to 50 token exchange requests per minute for each workload identity. This [service quota](/docs/platform/limits) appears on the workload identity's **Details** tab. Above the limit, `/oauth/token` returns `429 Too Many Requests` with the current limit in `RateLimit-WorkloadIdentityTokenExchange-Limit` and the seconds until reset in `RateLimit-WorkloadIdentityTokenExchange-Reset`. Because **Client ID** isn't a secret, caching `bkwi_` tokens protects this budget.

## Restrict which workloads can authenticate

A trust policy checks the issuer, audience, subject pattern, exact owner claims, and optional CEL conditions before minting a token. Use these controls together to restrict access to the exact repository, pipeline, branch, step, or cloud role that needs it.

<a id="lock-tokens-to-an-owner-with-claims"></a>

### Lock tokens to an owner with claims

Multi-tenant platforms sign OIDC tokens for every customer from a single issuer URL. **Claims** holds a JSON object of up to 10 top-level claims and the exact scalar values (string, number, or boolean) they must match:

```json
{
  "organization_id": "00000000-0000-4000-8000-000000000001"
}
```

For shared issuers that Buildkite recognizes, **Claims** must include an owner claim before Buildkite saves the workload identity:

- **Buildkite agents (`https://agent.buildkite.com`):** Must include `organization_id` or `organization_slug`.
- **GitHub Actions (`https://token.actions.githubusercontent.com`):** Must include `repository_id` or `repository_owner_id`.

Use immutable IDs (`organization_id`, `repository_id`, `repository_owner_id`) rather than slugs or names, which can change or be reused.

**Claims** compares JSON values strictly. The string `"42"` doesn't match the number `42`, missing claims fail, and array or object claims never match here. **Claims** cannot include `iss`, `aud`, `sub`, `exp`, `iat`, `nbf`, or `jti`, which Buildkite verifies directly.

<a id="write-claim-conditions"></a>

### Filter tokens with claim conditions

When exact top-level equality isn't enough, **Claim conditions** evaluates a [CEL](https://cel.dev/) expression against the token payload in `claims`. Buildkite mints a token only when the expression returns `true`.

For example, this condition accepts Buildkite agent tokens only from two pipelines on `release/` branches, excluding `release/legacy`:

```text
claims.pipeline_id in ["00000000-0000-4000-8000-000000000002",
                       "00000000-0000-4000-8000-000000000003"]
  && claims.build_branch.startsWith("release/")
  && claims.build_branch != "release/legacy"
```

Common checks include:

Check | Expression
----- | ----------
Match one of several values | `claims.step_key in ["deploy-staging", "deploy-production"]`
Exclude a value | `claims.build_branch != "release/legacy"`
Match a prefix or suffix | `claims.build_branch.startsWith("release/")`
Match a regular expression | `claims.build_branch.matches("^release/v[0-9]+$")`
Combine alternatives | <code>claims.build_branch == "main" &#124;&#124; claims.build_source == "schedule"</code>
Guard an optional claim | `has(claims.build_tag) && claims.build_tag.startsWith("v")`
Read an optional claim with a fallback | `claims.?step_key.orValue("") == "deploy"`
Read a nested claim map | `claims["https://sts.amazonaws.com/"].aws_account == "123456789012"`
{: class="responsive-table"}

Reading a claim that the token doesn't carry fails evaluation and rejects the token, unless you check `has()` first or use optional syntax (`claims.?name` or `claims[?"name"]`).

An expression can be up to 4,096 bytes, must read only `claims`, must not return `true` for an empty claim set, and can use only these CEL operators and functions:

- **Operators and lookups:** Comparison, boolean, arithmetic, ternary (`?:`), membership (`in`), field and map lookups, `has()`, and optional claim helpers (`claims.?name`, `claims[?"name"]`, `value()`, `orValue()`, `or()`, `hasValue()`)
- **Strings, lists, and numbers:** `size()`, `startsWith()`, `endsWith()`, `contains()`, `matches()`, `max()`, `min()`, `lowerAscii()`, `upperAscii()`, `split()`, `trim()`, `substring()`, `charAt()`, and `reverse()`
- **Types and times:** `int()`, `uint()`, `double()`, `string()`, `bool()`, `bytes()`, `dyn()`, `type()`, `timestamp()`, `duration()`, and date or time methods such as `getFullYear()`, `getDayOfWeek()`, and `getHours()`

List macros (`all()`, `exists()`, `map()`, `filter()`) and functions outside this list, such as `replace()`, `format()`, and `join()`, aren't supported.

<a id="oidc-token-requirements"></a>

### OIDC token requirements

Buildkite mints a token only when every verification check passes:

- **Identity and IP allowlists:** The workload identity is enabled, and the caller's IP address matches **Allowed IPs for token exchange requests** and your organization's [API IP allowlist](/docs/apis/managing-api-tokens#restricting-api-access-by-ip-address), when set.
- **Issuer and audience:** `iss` matches **OIDC issuer** character-for-character (including any trailing `/`), and `aud` is a string or string array containing **OIDC audience**.
- **Subject pattern:** `sub` is a non-empty string matching the entire **OIDC subject** pattern. Only `*` is allowed as a wildcard (`?`, `{`, `}`, `[`, and `\` are rejected), the pattern must include at least one non-wildcard character, matching is case-sensitive, and a leading `.` matches only a pattern starting with `.`.
- **Signature:** The JWT uses `RS256`, `RS384`, `RS512`, `PS256`, `PS384`, `PS512`, `ES256`, `ES384`, or `ES512`, and verifies against a key from the issuer's OIDC discovery `jwks_uri` or **JWKS override**.
- **Timestamps and one-hour OIDC cap:** The token hasn't expired (`exp` is in the future and after `iat`), `iat` and `nbf` (if present) are at most 60 seconds in the future, and `exp - iat` is 3,600 seconds (one hour) or less.
- **Claims and replay protection:** **Claims** and **Claim conditions** pass, and any `jti` claim is a non-empty string that this workload identity hasn't already accepted.

Buildkite agent, GitHub Actions, and AWS STS tokens default to five minutes, and [CircleCI](https://circleci.com/docs/guides/permissions-authentication/openid-connect-tokens/) tokens last one hour. [GitLab CI/CD](https://docs.gitlab.com/ci/secrets/id_token_authentication/) tokens inherit the job timeout, so jobs with a timeout over one hour fail the lifetime check.

By default, Buildkite fetches signing keys from the issuer's `.well-known/openid-configuration` document and caches them for up to one hour, refreshing automatically when an unknown key ID (`kid`) arrives. Set an HTTPS **JWKS override** URL when the issuer doesn't support discovery, or use inline JWKS JSON when Buildkite cannot reach the issuer over HTTPS. Inline keys never refresh automatically, so update them before rotating keys.

<a id="choose-pipeline-access"></a>

<a id="choose-resource-access"></a>

## Choose resource access

After a workload passes the trust policy, **Resource access** and **Scopes** decide what its `bkwi_` token can reach. Each row in **Resource access** supports **None** (the default), **Selected** (up to 10 resources), or **All** (every current and future resource of that type in your Buildkite organization):

- **Pipelines:** Pipelines in Buildkite Pipelines, including their builds, jobs, logs, artifacts, schedules, triggers, and rules.
- **Teams:** Teams, their visible members, and their resource assignments.
- **Clusters:** Clusters and their queues, agent tokens, maintainers, cache registries, secrets, and connected agents. Unclustered agents are never included.
- **Test suites:** [Buildkite Test Engine](/docs/pipelines/configure/tests) test suites and their runs, tests, test plans, and workflows.
- **Package registries:** [Buildkite Package Registries](/docs/package-registries) registries and their packages and registry tokens.
- **Workload identities:** Other workload identities in your Buildkite organization.

> 🚧 High-privilege scopes and grants
> Organization administration scopes (such as `read_organizations`, `write_organization_settings`, `write_organization_invitations`, and `read_audit_events`) apply across your entire Buildkite organization regardless of **Resource access**. Granting **All** access on **Workload identities** with `write_workload_identities` also lets a workload create and update other workload identities with broader scopes or resource access than its own token holds. Grant these only to dedicated administrative workloads. See [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).

Each minted token snapshots the workload identity's resource access, scopes, and IP allowlist at exchange time. Editing a workload identity affects only newly minted tokens. Select **Disable** or **Delete** on the workload identity to cut off active tokens immediately, or call [`DELETE /v2/access-token`](/docs/apis/rest-api/access-token#revoke-the-current-token) from the workload to revoke its own current token. Disabling an identity doesn't remove credentials or schedules its tokens already created; see [Access that outlives a token](/docs/apis/workload-identity-federation/supported-endpoints#access-that-outlives-the-token).

<a id="troubleshooting"></a>

## Troubleshoot failed exchanges and API errors

Failed token exchanges return [RFC 6749 §5.2](https://datatracker.ietf.org/doc/html/rfc6749#section-5.2) JSON responses with an `error` code and, when safe to disclose, an `error_description`:

`error` | `error_description` | Fix
------- | ------------------- | ---
`invalid_client` | A specific claim or replay error, or omitted | Fix the named claim or `jti` issue. When `error_description` is omitted, see [Find why a token exchange failed](#troubleshooting-find-why-a-token-exchange-failed).
`invalid_request` | `Missing required parameter: …` | Include `grant_type`, `client_id`, `client_assertion_type`, and `client_assertion`.
`invalid_request` | `expires_in exceeds maximum allowed TTL of … seconds` | Lower `expires_in` to **Maximum token lifetime (seconds)** or less, or omit it.
`invalid_scope` | `Requested scopes exceed grantable scopes` | Omit `scope` to use the configured **Scopes**, or add the requested scopes under **Grantable scopes**.
`invalid_scope` | `No scopes requested and no default scopes configured` | Select scopes in **Scopes** on the workload identity, or pass `scope` in the request.
{: class="responsive-table"}

<a id="troubleshooting-find-why-a-token-exchange-failed"></a>

### Find why a token exchange failed

Buildkite omits `error_description` on `invalid_client` responses for pre-signature failures, such as a wrong `client_id`, a disabled workload identity, a blocked caller IP address, an `iss` mismatch, or an invalid signature. Failed exchanges aren't recorded in the audit log.

To inspect a rejected token, decode its header and payload inside your workload. Never print the raw token to logs, because an unexpired token can still be exchanged:

```bash
# Header: signing algorithm (alg) and key ID (kid)
echo "$OIDC_TOKEN" | jq -R 'split(".")[0] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson'

# Payload: iss, aud, sub, timestamps, and custom claims
echo "$OIDC_TOKEN" | jq -R 'split(".")[1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson'
```

Compare the decoded values against [OIDC token requirements](#oidc-token-requirements):

- **Trailing slash on `iss`:** `https://issuer.example.com` and `https://issuer.example.com/` don't match.
- **Incomplete `sub` pattern:** **OIDC subject** must match the full `sub` string. Use `*` for segments that change per run, such as commit SHAs or step keys.
- **JSON type mismatch or missing optional claim:** `"123"` doesn't match `123`, and reading a missing claim in **Claim conditions** fails unless guarded with `has()` or `claims.?name`.
- **Reused `jti`:** A retry sent the same OIDC token instead of requesting a new one.

### Fix 403, 404, and null API responses

Missing a required scope returns `403 Forbidden` on REST and a scope error on GraphQL. When a `bkwi_` token has the required scope (such as `read_builds`) but lacks **Resource access** to the target pipeline, cluster, team, test suite, package registry, or workload identity, REST returns `404 Not Found` and GraphQL returns `null`. Add the resource to **Resource access**, then exchange a new OIDC token.

## Next steps

- **Review permissions by product area:** See [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints) for REST, GraphQL, and package client rules.
- **Configure CI or cloud workloads:** Follow [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents) or [Working with AWS](/docs/apis/workload-identity-federation/aws).
- **Manage Buildkite with infrastructure as code:** Follow [Working with Terraform](/docs/apis/workload-identity-federation/terraform) to run the Buildkite Terraform provider with short-lived tokens.
