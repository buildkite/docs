# Working with the Buildkite Terraform provider

You can run the [Buildkite Terraform provider](/docs/platform/terraform-provider) with a short-lived `bkwi_` token from [workload identity federation](/docs/apis/workload-identity-federation) instead of storing a static API access token in CI secrets. Workload tokens support fine-grained scopes across both REST and GraphQL without needing the `graphql` scope.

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

[Create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity) using the **Buildkite Agents** preset, restrict **Claim conditions** to your apply step on `main` (for example, `claims.build_branch == "main" && claims.?step_key.orValue("") == "terraform-apply"`), grant the **Resource access** and **Scopes** for the resources you manage, and set **Maximum token lifetime (seconds)** to cover your Terraform run (for example, `1800`).

In `pipeline.yml`, request an agent OIDC token, exchange it into `BUILDKITE_API_TOKEN`, and run Terraform (`$$` escapes `$` during pipeline upload so variables evaluate at job runtime):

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

You can use the same pattern from GitHub Actions or cloud workloads by exchanging that platform's OIDC token into `BUILDKITE_API_TOKEN` before running `terraform plan` or `terraform apply`.

## Scopes and resource access reference

When refreshing state, Terraform reads linked fields on each resource (for example, a pipeline's cluster, teams, and template). Use **All** in **Resource access** when Terraform creates new top-level resources, or **Selected** when managing existing ones:

Terraform resources | Scopes | Resource access
------------------- | ------ | ---------------
Pipelines, schedules, webhooks, and triggers | `read_organizations`, `read_pipelines`, `write_pipelines`, `read_clusters`, `read_teams`, `read_pipeline_templates` (add `write_teams` when assigning teams) | **Pipelines**, **Clusters**, and **Teams**
Pipeline templates | `read_organizations`, `read_pipeline_templates`, `write_pipeline_templates` | **Pipelines** (**All**)
Organization rules | `read_organizations`, `read_rules`, `write_rules`, plus the pipeline scopes above | **Pipelines** (source and target) and **Clusters**
Clusters, queues, agent tokens, maintainers, and cache registries | `read_organizations`, `read_clusters`, `write_clusters` | **Clusters** (add **Teams** for team maintainers)
Cluster secrets | `read_secrets_details`, `write_secrets` | **Clusters**
Teams and resource assignments | `read_organizations`, `read_teams`, `write_teams` (plus `read_pipelines`, `read_suites`, or `read_registries` for assignments) | **Teams** plus the assigned resource type
Buildkite Test Engine suites and workflows | `read_suites`, `write_suites`, `read_teams` | **Test suites** and **Teams**
Buildkite Package Registries | `read_registries`, `write_registries`, `delete_registries` | **Package registries** and **Teams**
Workload identities | `read_workload_identities`, `write_workload_identities`, `delete_workload_identities` | **Workload identities** (cannot update itself)
Organization settings, banners, memberships, and notifications | `read_organizations`, `read_user`, plus the read and write scopes for the settings you manage (for example, `read_organization_settings` and `write_organization_settings` for banners; see [Organization administration](/docs/apis/workload-identity-federation/supported-endpoints#organization-administration)) | Not filtered by **Resource access** (add **Teams** when inviting into teams)
{: class="responsive-table"}

Two provider limits apply:

- **Token lifetime:** Terraform reads `BUILDKITE_API_TOKEN` once at startup, and workload tokens last up to one hour (`3600` seconds). Size `--lifetime` and **Maximum token lifetime (seconds)** so your full `terraform apply` finishes before expiry.
- **Unsupported resources:** Team members (`buildkite_team_member`), unclustered agent tokens (`buildkite_agent_token`), and creating or updating portals (`buildkite_portal`) aren't supported with workload tokens.
