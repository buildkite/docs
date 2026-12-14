# Working with the Buildkite Terraform provider

You can run the [Buildkite Terraform provider](/docs/platform/terraform-provider) with a short-lived `bkwi_` Buildkite workload token from [workload identity federation](/docs/apis/workload-identity-federation) instead of storing a static API access token in CI secrets. Workload tokens support fine-grained scopes across both REST and GraphQL without needing the `graphql` scope.

## Run Terraform in a Buildkite Pipelines job

Configure `provider.tf` with your Buildkite organization slug, omitting `api_token` so Terraform reads `BUILDKITE_API_TOKEN` from the environment:

```hcl
terraform {
  required_providers {
    buildkite = {
      source  = "buildkite/buildkite"
      version = "~> 1.0"
    }
  }
}

provider "buildkite" {
  organization = "acme-inc"
}
```
{: codeblock-file="provider.tf"}

Next, [create a workload identity](/docs/apis/workload-identity-federation/buildkite-agents#create-the-workload-identity) using the **Buildkite Agents** preset. Lock the trust policy down to your Terraform pipeline and apply step, and select the **Resource access** and **Scopes** for the resources your configuration manages.

In `pipeline.yml`, request an agent OIDC token, exchange it into `BUILDKITE_API_TOKEN`, and run Terraform:

```yaml
steps:
  - label: "Apply Buildkite Terraform"
    key: "terraform-apply"
    env:
      BUILDKITE_CLIENT_ID: "YOUR_CLIENT_ID"
      BUILDKITE_AUDIENCE: "YOUR_OIDC_AUDIENCE"
    command: |
      OIDC_TOKEN="$$(buildkite-agent oidc request-token \
        --audience "$$BUILDKITE_AUDIENCE" \
        --lifetime 1800)"

      export BUILDKITE_API_TOKEN="$$(curl -sSf https://buildkite.com/oauth/token \
        -d "grant_type=client_credentials" \
        -d "client_id=$$BUILDKITE_CLIENT_ID" \
        -d "client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer" \
        -d "client_assertion=$$OIDC_TOKEN" | jq -r .access_token)"

      terraform init
      terraform apply -auto-approve
```
{: codeblock-file="pipeline.yml"}

Use `$$` in `pipeline.yml` so environment variables evaluate on the agent rather than during pipeline upload. You can follow the same pattern from GitHub Actions or other OIDC platforms by exchanging their OIDC token into `BUILDKITE_API_TOKEN` before running `terraform plan` or `terraform apply`.

<a id="scopes-and-resource-access-reference"></a>

## Permissions and limits

- **Linked read scopes:** When Terraform refreshes state, it also reads related fields on each resource. For example, managing `buildkite_pipeline` reads the pipeline's organization, cluster, teams, and pipeline template, so grant the read scopes and **Resource access** for those linked resources alongside `read_pipelines` and `write_pipelines`. Creating new top-level resources requires **All** access for that resource type; see [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints).
- **Token lifetime:** Terraform reads `BUILDKITE_API_TOKEN` once at startup and doesn't refresh it during a run. Workload tokens last up to one hour (`3600` seconds), so set `--lifetime` on the OIDC token and **Maximum token lifetime (seconds)** on the workload identity to cover your full `terraform apply`.
- **Unsupported resources:** Team members (`buildkite_team_member`), unclustered agent tokens (`buildkite_agent_token`), creating or updating portals (`buildkite_portal`), Buildkite Releases resources, and updating the workload identity that minted the current token aren't supported.
