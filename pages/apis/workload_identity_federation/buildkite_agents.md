# Working with Buildkite agents

A job running on a Buildkite agent in Buildkite Pipelines can use [workload identity federation](/docs/apis/workload-identity-federation) to exchange its agent [OIDC token](/docs/agent/cli/reference/oidc) for a short-lived `bkwi_` Buildkite workload token, without storing a static API token in job secrets or environment hooks. To run Terraform from a job, see [Working with the Buildkite Terraform provider](/docs/apis/workload-identity-federation/terraform).

## Create the workload identity

Follow [Create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity) and select **Buildkite Agents** as the **Provider**. Selecting **Buildkite Agents** fills in the issuer, audience, a subject template, and your `organization_id` claim.

Before saving, narrow the trust policy as much as possible:

- **OIDC subject:** Replace `<pipeline-slug>` in the default pattern and keep the branch and step segments as specific as your workflow allows.
- **Claims:** Be as specific on the owner claims as possible. By default, Buildkite adds `organization_id`, and where possible you should lock it down further to a specific `pipeline_id` or `cluster_id`.
- **Claim conditions:** For dynamic checks, such as matching branch prefixes, multiple pipelines, build sources, or specific step keys, use [claim conditions](/docs/apis/workload-identity-federation#write-claim-conditions).

Select the resources the job needs in **Resource access**, choose its scopes in **Scopes**, and save the workload identity. Copy the **Client ID** and **OIDC audience** from the **Details** tab.

## Exchange the token in a job

On Buildkite agent v4.23.0 or later, [`buildkite-agent api request-token`](/docs/agent/cli/reference/api) requests an OIDC token for the current job, exchanges it at `https://buildkite.com/oauth/token`, and prints the `bkwi_` workload token (`$$` escapes `$` during pipeline upload so variables evaluate on the agent):

```yaml
steps:
  - label: "Call Buildkite APIs"
    env:
      BUILDKITE_CLIENT_ID: "YOUR_CLIENT_ID"
    command: |
      BUILDKITE_API_TOKEN="$$(buildkite-agent api request-token \
        --client-id "$$BUILDKITE_CLIENT_ID")"
```
{: codeblock-file="pipeline.yml"}

Replace `YOUR_CLIENT_ID` with the workload identity's **Client ID**.

The command requests the OIDC token with the default **OIDC audience** that the **Buildkite Agents** provider fills in, and redacts both tokens from the job log. Each run mints a new OIDC token, so run the command again whenever you need a fresh workload token. Add `--scope` to request fewer scopes than the workload identity grants, or `--lifetime` to request a shorter lifetime than its **Maximum token lifetime (seconds)**.

If you changed the **OIDC audience**, or your trust policy relies on a custom subject or optional claims, request the OIDC token yourself and pass it on standard input with `--oidc-token -`:

```bash
buildkite-agent oidc request-token \
  --audience "$BUILDKITE_AUDIENCE" --claim queue_id \
  | buildkite-agent api request-token \
    --client-id "$BUILDKITE_CLIENT_ID" --oidc-token -
```

`--oidc-token` also accepts an OIDC token from another provider, read from a file (`file://PATH`) or an inherited file descriptor (`fd://N`).

The command exits with status `77` when Buildkite refuses the exchange, such as when the job doesn't match the trust policy or requests a scope that the workload identity doesn't grant. Retrying won't help until you fix the workload identity or the request. See the [`api request-token` reference](/docs/agent/cli/reference/api) for every option.

On older agents, request an OIDC token with [`buildkite-agent oidc request-token`](/docs/agent/cli/reference/oidc) and [exchange it](/docs/apis/workload-identity-federation#exchange-an-oidc-token) yourself.

## Request the token in a hook

To give every command in a job a workload token, request it in an agent `environment` hook or a repository `pre-command` hook. See [Job lifecycle hooks](/docs/agent/hooks#job-lifecycle-hooks) for where each hook runs.

> 🚧 Request the token only in jobs that need it
> Each workload identity allows 50 token exchanges per minute by default, and every job that runs the hook makes one. An agent `environment` hook runs for every job on the agent, and a repository `pre-command` hook runs for every job that builds the repository. Check the pipeline or step before requesting the token, so jobs that don't call Buildkite APIs don't use up the [rate limit](/docs/apis/workload-identity-federation#token-lifetime-renewal-and-rate-limits) or fail when the trust policy rejects them.

Assign the token first, then export it in a separate command. In `export BUILDKITE_API_TOKEN="$(...)"`, a failed command doesn't stop the hook because the line returns the exit status of `export`, so the job runs on with an empty token:

```bash
#!/bin/bash
set -euo pipefail

if [[ "$BUILDKITE_PIPELINE_SLUG" == "deploy-tools" ]]; then
  BUILDKITE_API_TOKEN="$(buildkite-agent api request-token \
    --client-id "YOUR_CLIENT_ID")"
  export BUILDKITE_API_TOKEN
fi
```
{: codeblock-file="hooks/environment"}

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

Optional claims such as `cluster_id` and `queue_id` are included only when requested with [`--claim`](/docs/agent/cli/reference/oidc#claims-optional-claims):

```bash
buildkite-agent oidc request-token --audience "$BUILDKITE_AUDIENCE" --claim cluster_id --claim queue_id
```

Then check those claims in **Claims** or **Claim conditions**:

```text
claims.?queue_id.orValue("") == "00000000-0000-4000-8000-000000000005"
```
