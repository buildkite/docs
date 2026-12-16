# Working with Buildkite agents

A job running on a Buildkite agent in Buildkite Pipelines can use [workload identity federation](/docs/apis/workload-identity-federation) to exchange its agent [OIDC token](/docs/agent/cli/reference/oidc) for a short-lived `bkwi_` Buildkite workload token, without storing a static API token in job secrets or environment hooks. To run Terraform from a job, see [Working with the Buildkite Terraform provider](/docs/apis/workload-identity-federation/terraform).

## Create the workload identity

[Create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity) and select **Buildkite Agents** as the **Provider**. The preset fills in these default values, which match the OIDC token that `buildkite-agent api request-token` requests. Keep them when you save, apart from replacing `<pipeline-slug>`. To create the workload identity with the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities#create-a-workload-identity), set the same values:

Field | API property | Default value
----- | ------------ | -------------
**OIDC issuer** | `oidc_issuer` | `https://agent.buildkite.com`
**OIDC audience** | `oidc_audience` | `https://api.buildkite.com/v2/organizations/YOUR_ORGANIZATION_UUID`
**OIDC subject** | `oidc_subject` | `organization:YOUR_ORGANIZATION_SLUG:pipeline:<pipeline-slug>:ref:refs/heads/main:commit:*:step:*`
**Claims** | `oidc_claims` | `organization_id` set to `YOUR_ORGANIZATION_UUID`

To change any of these values, see [Change the default values](#change-the-default-values).

## Exchange the token in a job

On Buildkite agent v4.23.0 or later, [`buildkite-agent api request-token`](/docs/agent/cli/reference/api) requests an OIDC token for the current job, exchanges it at `https://buildkite.com/oauth/token`, and prints the `bkwi_` workload token (`$$` escapes `$` during pipeline upload so variables evaluate on the agent):

```yaml
steps:
  - label: "Fetch Buildkite API token"
    command: |
      BUILDKITE_API_TOKEN="$$(buildkite-agent api request-token \
        --client-id "YOUR_CLIENT_ID")"
```
{: codeblock-file="pipeline.yml"}

Replace `YOUR_CLIENT_ID` with the workload identity's **Client ID** from its **Details** tab, or the `client_id` that the API returns.

The command redacts both tokens from the job log. Each run mints a new OIDC token. Run the command again whenever you need a fresh workload token. Add `--scope` to request fewer scopes than the workload identity grants, or `--lifetime` to request a shorter lifetime than its **Maximum token lifetime (seconds)**.

The command exits with status `77` when Buildkite refuses the exchange, such as when the job doesn't match the trust policy or requests a scope that the workload identity doesn't grant. Retrying won't help until you fix the workload identity or the request. See the [`api request-token` reference](/docs/agent/cli/reference/api) for every option.

On older agents, request an OIDC token with [`buildkite-agent oidc request-token`](/docs/agent/cli/reference/oidc) and [exchange it](/docs/apis/workload-identity-federation#exchange-an-oidc-token) yourself.

## Change the default values

If you change the **OIDC audience** or **OIDC subject**, or check optional claims, the OIDC token that `api request-token` requests by default no longer matches the workload identity. Request the OIDC token yourself with [`buildkite-agent oidc request-token`](/docs/agent/cli/reference/oidc), using `--audience`, [`--subject-claim`](/docs/agent/cli/reference/oidc#custom-subject-claims), or [`--claim`](/docs/agent/cli/reference/oidc#claims-optional-claims) to match your values, and pass it on standard input with `--oidc-token -`:

```bash
buildkite-agent oidc request-token \
  --audience "YOUR_OIDC_AUDIENCE" --claim queue_id \
  | buildkite-agent api request-token \
    --client-id "YOUR_CLIENT_ID" --oidc-token -
```

`--oidc-token` also accepts an OIDC token from another provider, read from a file (`file://PATH`) or an inherited file descriptor (`fd://N`).

<a id="limit-which-jobs-can-exchange-tokens"></a>

## Narrow which jobs can exchange tokens

Use **Claims** for exact equality checks and [claim conditions](/docs/apis/workload-identity-federation#write-claim-conditions) for dynamic checks beyond what `sub` carries. See the [OIDC token claims reference](/docs/agent/cli/reference/oidc#claims) for every available claim.

Claim | Value | Typical check
----- | ----- | -------------
`organization_id` | UUID of your Buildkite organization | Pin tokens to your organization in **Claims** (required unless `organization_slug` is set).
`pipeline_id` | UUID of the pipeline | Lock down to specific pipelines without relying on mutable slugs.
`build_branch` | Branch name, such as `main` | Allow only protected or release branches.
`build_tag` | Git tag, present only on tagged builds | Allow only tagged release builds (`has(claims.build_tag)`).
`step_key` | Step `key`, or `null` when unset | Restrict token minting to a single step such as `deploy`.
`build_source` | How the build started, such as `webhook` or `schedule` | Accept only scheduled or webhook-triggered builds.
`runner_environment` | `buildkite-hosted` or `self-hosted` | Restrict to Buildkite hosted agents or self-hosted agents.

For example, this **Claim conditions** expression accepts only the `deploy` step of one pipeline on `main`:

```text
claims.pipeline_id == "00000000-0000-4000-8000-000000000002"
  && claims.build_branch == "main"
  && claims.?step_key.orValue("") == "deploy"
```

Prefer immutable UUID claims (`organization_id`, `pipeline_id`, `cluster_id`, `queue_id`) over slugs, because renaming a pipeline or organization frees its old slug for reuse.

Optional claims such as `cluster_id` and `queue_id` are included only when you [request them](#change-the-default-values). Then check those claims in **Claims** or **Claim conditions**:

```text
claims.?queue_id.orValue("") == "00000000-0000-4000-8000-000000000005"
```
