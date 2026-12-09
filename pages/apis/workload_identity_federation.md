# Workload identity federation

_Workload identity federation_ lets an automated workload, such as a job running on a Buildkite agent, a service on AWS, or a GitHub Actions workflow, call the [Buildkite REST API](/docs/apis/rest-api) without storing a long-lived secret. Instead of holding a static credential, the workload exchanges a short-lived [OpenID Connect (OIDC)](https://openid.net/developers/how-connect-works/) token from its platform for a short-lived [Buildkite API access token](/docs/apis/managing-api-tokens) (`bkwi_`).

> 📘 Private preview feature
> Workload identity federation is currently in private preview and is only available to Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan. To have it enabled for your Buildkite organization, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

Access starts at zero. An organization administrator creates a _workload identity_ that answers two questions: which workloads Buildkite trusts (the trust policy) and what their tokens can reach (resource access and scopes). Until you grant access to specific resources and scopes, minted tokens can't reach anything in your Buildkite organization.

Choose workload identity federation when your runtime already issues OIDC tokens:

- **Workload identity federation:** A platform-managed workload exchanges its OIDC token for a `bkwi_` token that acts as the workload identity itself.
- **[OAuth Token Exchange](/docs/apis/oauth-token-exchange):** Your own service signs JWT assertions with a private key to mint tokens on behalf of specific Buildkite users.
- **[OIDC in Buildkite Pipelines](/docs/pipelines/security/oidc):** A Buildkite Pipelines job presents its agent OIDC token to external cloud providers such as AWS or Google Cloud.

## How it works

Once an administrator [creates a workload identity](#create-a-workload-identity), every API session passes two verification gates: one when minting the token, and another on each API request:

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/how-it-works.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "how-it-works.png", width: 1678/2, height: 1110/2, alt: "Sequence diagram showing a workload requesting an OIDC token from its OIDC provider, exchanging it at the Buildkite token exchange endpoint for a short-lived bkwi_ token, and calling the Buildkite REST API", class: "no-decoration" %>

1. The workload requests an OIDC token from its platform's identity provider, passing the audience configured on the workload identity.
1. The identity provider returns a signed OIDC token carrying claims about the workload, such as its repository, pipeline, branch, or IAM role.
1. The workload sends the workload identity's client ID and the OIDC token to `https://buildkite.com/oauth/token`.
1. Buildkite verifies the OIDC signature, timestamps, and trust policy, then returns a short-lived `bkwi_` API access token. That token acts as the workload identity, not as a person.
1. The workload calls the Buildkite REST API with `Authorization: Bearer bkwi_...`.
1. Buildkite checks both the token's scopes and its granted resources before returning a response.

## Create a workload identity

You must be a Buildkite organization administrator to create or edit workload identities. You can configure them in the Buildkite interface or through the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities). For platform-specific presets, see [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents) and [Working with AWS](/docs/apis/workload-identity-federation/aws).

To create a workload identity in the Buildkite interface:

1. Navigate to your organization's [**Workload Identities**](https://buildkite.com/organizations/~/workload-identities) settings, and select **New Workload Identity**.
1. In **Details**, enter a **Name** and **Description**.
1. In **Trust Policy**, specify which OIDC tokens Buildkite accepts:
    * **Provider:** Select **Buildkite Agents**, **AWS**, **GitHub Actions**, or **Custom** to prefill provider defaults.
    * **OIDC issuer:** The exact HTTPS URL in the token's `iss` claim.
    * **OIDC audience:** The value that the token's `aud` claim must contain. Keep the generated default, which is unique to your Buildkite organization.
    * **OIDC subject:** A pattern matching the token's `sub` claim, using `*` only where values vary between runs.
    * **Claims** (optional, required for shared issuers): Exact top-level claim values that pin tokens to your account.
    * **Claim conditions** (optional): A Common Expression Language (CEL) expression for multi-value, prefix, optional, or nested claim checks.
    * **JWKS override** (optional, under **Advanced settings**): An HTTPS [JSON Web Key Set (JWKS)](https://datatracker.ietf.org/doc/html/rfc7517) URL or inline JWKS JSON when the issuer doesn't publish keys through OIDC discovery.

    **Note:** A broad trust policy lets unintended workloads mint tokens for your Buildkite organization. Keep **OIDC subject** as specific as possible, and narrow it further with **Claims** and **Claim conditions**.

1. In **Resource access**, select **Edit** on each resource type the workload needs, choose **None**, **Selected**, or **All**, and select **Done**.
1. In **Scopes**, select the default [API scopes](/docs/apis/managing-api-tokens#token-scopes) that minted tokens receive when the exchange request doesn't specify a `scope` parameter. To let exchange requests ask for additional scopes beyond the defaults, expand **Grantable scopes**, clear **Same as default**, and select the full set of allowed scopes.
1. In **Security**, configure token lifetime and optional network restrictions:
    * **Maximum token lifetime (seconds):** From 30 to 3,600 seconds (one hour, the default).
    * **Allowed IPs for token exchange requests** (optional, recommended): Space-separated CIDR ranges allowed to call `/oauth/token` for this identity.
    * **Allowed IPs for minted token usage** (optional, recommended): Space-separated CIDR ranges allowed to call Buildkite APIs with minted tokens.

1. Select **Create Workload Identity**.

After saving, open the **Details** tab to copy the **Client ID**, **Token endpoint**, and **OIDC audience** for your workload, and view the **Active tokens** count. None of these configuration values are secrets, so you can store them in CI variables or commit them to your repository.

Each workload identity trusts one issuer and one audience, so create a separate identity for each platform your workloads run on. A Buildkite organization can create up to 100 workload identities by default; see [Limits](/docs/platform/limits) to check your quota.

## Define which workloads you trust

Workload identity federation is only as strong as the trust policy that verifies incoming OIDC tokens. Buildkite layers exact issuer and audience checks, a subject pattern, exact owner claims, and optional CEL conditions so you can pin an identity to the narrowest workload context that needs access.

<a id="lock-tokens-to-an-owner-with-claims"></a>

### Pin shared issuers with exact claims

Multi-tenant platforms sign OIDC tokens for every customer from a single issuer URL. **Claims** holds a JSON object of up to 10 top-level claims and the exact scalar values (string, number, or boolean) they must match:

```json
{
  "organization_id": "00000000-0000-4000-8000-000000000001"
}
```

For shared issuers that Buildkite recognizes, **Claims** must include an owner claim before Buildkite saves the workload identity:

- **Buildkite agents (`https://agent.buildkite.com`):** Must include `organization_id` or `organization_slug`.
- **GitHub Actions (`https://token.actions.githubusercontent.com`):** Must include `repository_id` or `repository_owner_id`.

Prefer immutable IDs (`organization_id`, `repository_id`, `repository_owner_id`) over slugs or names that can change or be reused.

**Claims** compares JSON values strictly. The string `"42"` doesn't match the number `42`, missing claims fail, and array or object claims never match here. **Claims** can't include the registered claims `iss`, `aud`, `sub`, `exp`, `iat`, `nbf`, or `jti`, which Buildkite verifies directly.

<a id="write-claim-conditions"></a>

### Filter tokens with claim conditions

When exact top-level equality isn't enough, **Claim conditions** evaluates a [CEL](https://cel.dev/) expression against the token payload in `claims` and accepts the token only when the expression returns `true`.

For example, this condition accepts Buildkite agent tokens only from two pipelines on `release/` branches, excluding `release/legacy`:

```text
claims.pipeline_id in ["00000000-0000-4000-8000-000000000002",
                       "00000000-0000-4000-8000-000000000003"]
  && claims.build_branch.startsWith("release/")
  && claims.build_branch != "release/legacy"
```

Common patterns include:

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

Reading a claim that isn't in the token raises an evaluation error and rejects the request, unless you check `has()` first or use optional syntax (`claims.?name` or `claims[?"name"]`).

To keep token exchanges fast and predictable, an expression must be at most 4,096 bytes, reference `claims` (and no other variable), evaluate to `false` or an error on an empty claim set, and use only the supported CEL subset:

- Field and map lookups (`claims.name`, `claims["name"]`, `has()`), and optional claim helpers (`claims.?name`, `claims[?"name"]`, `value()`, `orValue()`, `or()`, `hasValue()`)
- Comparison, boolean, arithmetic, ternary (`?:`), and membership (`in`) operators
- String, list, and math functions: `size()`, `startsWith()`, `endsWith()`, `contains()`, `matches()`, `max()`, `min()`, `lowerAscii()`, `upperAscii()`, `split()`, `trim()`, `substring()`, `charAt()`, and `reverse()`
- Type and time helpers: `int()`, `uint()`, `double()`, `string()`, `bool()`, `bytes()`, `dyn()`, `type()`, `timestamp()`, `duration()`, and date and time methods such as `getFullYear()`, `getDayOfWeek()`, and `getHours()`

List comprehensions (`all()`, `exists()`, `map()`, `filter()`) and string-growing helpers such as `replace()`, `format()`, and `join()` aren't allowed.

<a id="oidc-token-requirements"></a>

### OIDC token and signing key rules

At exchange time, Buildkite mints a token only when every check passes:

- **Identity and IP checks:** The workload identity is enabled, and the caller's IP address satisfies both **Allowed IPs for token exchange requests** and your organization's [API IP allowlist](/docs/apis/managing-api-tokens#restricting-api-access-by-ip-address), if configured.
- **Issuer and audience:** `iss` matches **OIDC issuer** character-for-character (including any trailing `/`), and `aud` is a string or string array containing **OIDC audience**.
- **Subject pattern:** `sub` is a non-empty string matching the whole **OIDC subject** pattern. Only `*` is supported as a wildcard (`?`, `{`, `}`, `[`, and `\` aren't allowed), the pattern must contain at least one non-wildcard character, matching is case-sensitive, and a leading `.` only matches a pattern that starts with `.`.
- **Signature:** The JWT is signed with `RS256`, `RS384`, `RS512`, `PS256`, `PS384`, `PS512`, `ES256`, `ES384`, or `ES512`, and verifies against a matching key from the issuer's OIDC discovery `jwks_uri` or the configured **JWKS override**.
- **Timestamps and maximum OIDC lifetime:** The token hasn't expired (`exp` is in the future and after `iat`), `iat` and `nbf` (if present) are no more than 60 seconds in the future, and `exp - iat` is one hour (3,600 seconds) or less.
- **Claims and replay protection:** **Claims** and **Claim conditions** match, and if `jti` is present, it is a non-empty string that this workload identity hasn't already accepted.

Buildkite agent, GitHub Actions, and AWS STS tokens default to five minutes, and [CircleCI](https://circleci.com/docs/guides/permissions-authentication/openid-connect-tokens/) tokens last one hour. [GitLab CI/CD](https://docs.gitlab.com/ci/secrets/id_token_authentication/) ID tokens inherit the job timeout, so jobs with a timeout over one hour fail the lifetime check unless shortened.

By default, Buildkite discovers signing keys from the issuer's `.well-known/openid-configuration` document and caches fetched keys for up to one hour, refreshing automatically when an unknown key ID (`kid`) arrives during key rotation. Use an HTTPS **JWKS override** URL when the issuer doesn't expose standard discovery, or inline JWKS JSON only when Buildkite can't reach the issuer over HTTPS. Inline keys don't refresh automatically, so update them before rotating signing keys.

<a id="choose-pipeline-access"></a>

<a id="choose-resource-access"></a>

## Choose what tokens can access

Once a workload passes the trust policy, **Resource access** and **Scopes** together decide what its `bkwi_` token can do:

- **Resource access** scopes tokens to **None** (the default), **Selected** (up to 10 resources per type), or **All** (every current and future resource in your Buildkite organization) across five rows: **Pipelines**, **Teams**, **Clusters**, **Test suites**, and **Package registries**.
- **Scopes** choose which operations are allowed, such as `read_builds` or `write_packages`. By default, **Grantable scopes** is set to **Same as default**, so every minted token gets your selected scopes. Clearing **Same as default** lets callers request a narrower `scope` subset on each exchange.

> 🚧 Organization administration scopes aren't filtered by Resource access
> Scopes such as `read_organizations`, `write_organization_settings`, `write_organization_invitations`, and `read_audit_events` act across your entire Buildkite organization regardless of **Resource access**. Grant them only when the workload needs organization-wide access. For the full breakdown by product area, see [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).

Each minted token snapshots the workload identity's resource access, scopes, and IP allowlist at exchange time, so editing a workload identity affects only newly minted tokens. To cut off tokens that are already active, select **Disable** or **Delete** on the workload identity so existing tokens stop authenticating immediately. A workload can also revoke its own current token early with [`DELETE /v2/access-token`](/docs/apis/rest-api/access-token#revoke-the-current-token). Disabling an identity doesn't undo persistent resources its tokens already created, such as agent tokens or schedules; see [Access that outlives a token](/docs/apis/workload-identity-federation/supported-endpoints#access-that-outlives-the-token).

## Exchange an OIDC token

At runtime, the workload requests an OIDC token from its platform, exchanges it at `https://buildkite.com/oauth/token`, and passes the returned `bkwi_` token in the `Authorization` header:

```bash
# 1. Request an OIDC token from the workload's platform (here, a Buildkite agent).
OIDC_TOKEN="$(buildkite-agent oidc request-token \
  --audience "$BUILDKITE_AUDIENCE")"

# 2. Exchange the OIDC token for a short-lived Buildkite API access token.
BUILDKITE_API_TOKEN="$(curl -sSf https://buildkite.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$BUILDKITE_CLIENT_ID" \
  -d "client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer" \
  -d "client_assertion=$OIDC_TOKEN" | jq -r .access_token)"

# 3. Call the Buildkite REST API with the minted token.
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
`scope` | No | Space-separated subset of the identity's grantable scopes. Defaults to the identity's default scopes.
`expires_in` | No | Requested token lifetime in seconds, up to the identity's **Maximum token lifetime (seconds)**.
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

The token works only for your Buildkite organization, with the Buildkite REST API and (when package scopes and registry access are granted) `packages.buildkite.com`.

<a id="exchange-an-oidc-token-token-lifetime"></a>

<a id="exchange-an-oidc-token-get-a-new-oidc-token-for-each-exchange"></a>

### Token lifetime, renewal, and rate limits

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/token-lifetime.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "token-lifetime.png", width: 1924/2, height: 1538/2, alt: "Sequence diagram showing a workload exchanging a fresh OIDC token promptly, reusing the cached bkwi_ token across API calls, and requesting a new OIDC token with a new jti when renewing or retrying", class: "no-decoration" %>

Plan your client code around three operational rules:

- **Exchange promptly and cache the `bkwi_` token:** A `bkwi_` token never outlives the OIDC token it came from. Its lifetime is the earliest of the OIDC token's `exp` claim, the workload identity's **Maximum token lifetime (seconds)**, and any `expires_in` value in the request. Exchange the OIDC token right after requesting it, then cache and reuse the `bkwi_` token across API requests until shortly before it expires.
- **Request a fresh OIDC token on every exchange or retry:** When an OIDC token contains a `jti` (JWT ID) claim, as Buildkite agent, GitHub Actions, and AWS STS tokens do, the workload identity accepts that `jti` only once until the OIDC token expires, preventing replay if an OIDC token leaks. Reusing the same OIDC token, including when retrying after a network timeout, fails with `invalid_client`. Always request a fresh OIDC token before exchanging again. OIDC tokens without a `jti` claim can be exchanged more than once until they expire.
- **Stay within the 50 exchanges per minute limit:** Buildkite allows up to 50 token exchange requests per minute for each workload identity. Above that limit, `/oauth/token` returns `429 Too Many Requests` with the seconds until reset in `RateLimit-WorkloadIdentityTokenExchange-Reset`. Because **Client ID** isn't secret, caching `bkwi_` tokens avoids burning this budget.

<a id="troubleshooting"></a>

## Troubleshoot failed exchanges and 404 responses

Failed token exchanges return [RFC 6749 §5.2](https://datatracker.ietf.org/doc/html/rfc6749#section-5.2) JSON responses with an `error` code and, when safe to disclose, an `error_description`:

`error` | `error_description` | How to fix it
------- | ------------------- | -------------
`invalid_client` | A specific claim or replay error, or omitted | Fix the named claim or `jti` issue. If `error_description` is omitted, see [Inspect a rejected OIDC token](#troubleshooting-find-why-a-token-exchange-failed).
`invalid_request` | `Missing required parameter: …` | Include `grant_type`, `client_id`, `client_assertion_type`, and `client_assertion`.
`invalid_request` | `expires_in exceeds maximum allowed TTL of … seconds` | Lower `expires_in` to at most **Maximum token lifetime (seconds)**, or omit it.
`invalid_scope` | `Requested scopes exceed grantable scopes` | Request only scopes included in **Grantable scopes**, or omit `scope` to use the defaults.
`invalid_scope` | `No scopes requested and no default scopes configured` | Select default scopes in **Scopes** on the workload identity, or pass `scope` in the request.
{: class="responsive-table"}

<a id="troubleshooting-find-why-a-token-exchange-failed"></a>

### Inspect a rejected OIDC token

Buildkite returns `invalid_client` without an `error_description` for pre-signature failures, such as a wrong `client_id`, a disabled workload identity, a blocked caller IP address, an `iss` mismatch, or an invalid signature, so unauthenticated callers can't probe an identity's configuration. Failed exchanges aren't written to the audit log.

To diagnose a silent `invalid_client` error, decode the OIDC token's header and payload inside your workload (never print the raw token to logs, because an unexpired token could still be exchanged):

```bash
# Header: signing algorithm (alg) and key ID (kid)
echo "$OIDC_TOKEN" | jq -R 'split(".")[0] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson'

# Payload: iss, aud, sub, timestamps, and custom claims
echo "$OIDC_TOKEN" | jq -R 'split(".")[1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson'
```

Compare the decoded output against [OIDC token and signing key rules](#oidc-token-requirements):

- **Trailing slash on `iss`:** `https://issuer.example.com` and `https://issuer.example.com/` don't match.
- **Incomplete `sub` pattern:** **OIDC subject** must match the entire `sub` string; add `*` for run-specific segments such as commit SHAs or step keys.
- **JSON type mismatch or missing optional claim:** `"123"` doesn't match `123`, and reading an absent claim in **Claim conditions** fails unless guarded with `has()` or `claims.?name`.
- **Replayed `jti`:** A retry reused the same OIDC token instead of requesting a new one.

### Fix REST API requests that return 404

When a `bkwi_` token has the required scope (for example, `read_builds`) but can't reach the target pipeline, cluster, team, test suite, or package registry, the Buildkite REST API returns `404 Not Found` rather than `403 Forbidden`. Update **Resource access** on the workload identity to include that resource, then mint a new `bkwi_` token.
