# Working with Terraform

You can run the [Buildkite Terraform provider](/docs/platform/terraform-provider) with short-lived `bkwi_` tokens from [workload identity federation](/docs/apis/workload-identity-federation) instead of storing a static API access token in CI secrets. Workload tokens authenticate both REST and GraphQL provider calls without the `graphql` scope.

## Run Terraform in a Buildkite Pipelines job

1. Configure the provider in `provider.tf` with your Buildkite organization slug. Omit `api_token` so the provider reads `BUILDKITE_API_TOKEN` from the environment:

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

1. Create a workload identity using the **Buildkite Agents** preset (see [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents)). Configure **Resource access** and **Scopes** for the Terraform resources you manage (see [Choose scopes and resource access](#choose-scopes-and-resource-access)), and set **Maximum token lifetime (seconds)** to cover your longest Terraform run (for example, `1800`).

1. In `pipeline.yml`, request an agent OIDC token with a matching `--lifetime`, exchange it for `BUILDKITE_API_TOKEN`, and run Terraform:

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

    You can use the same pattern from GitHub Actions or AWS by exchanging that platform's OIDC token into `BUILDKITE_API_TOKEN` before running `terraform plan` or `terraform apply`.

## Plan for token lifetime

Keep two provider behaviors in mind for longer Terraform runs:

- **No token refresh during a run:** The Buildkite Terraform provider reads `BUILDKITE_API_TOKEN` once when initializing and never exchanges or refreshes it mid-run.
- **One-hour maximum lifetime:** Workload tokens default to 20 minutes and last at most one hour (`3600` seconds), capped by the OIDC token's expiry. Buildkite agent OIDC tokens default to five minutes unless you pass `--lifetime`. If `terraform plan` or `terraform apply` runs past the token's expiry, remaining API calls fail. Size both the OIDC token lifetime and **Maximum token lifetime (seconds)** to cover the entire run, or split large configurations into smaller states.

## Choose scopes and resource access

Terraform selects broad GraphQL fragments when creating, refreshing, or importing resources. For example, reading `buildkite_pipeline` also selects the pipeline's webhook URL, cluster, teams, and pipeline template, so a token managing pipelines needs all six scopes below even when your HCL omits optional fields. Because GraphQL `node(id:)` lookups check scopes only for the concrete type returned, a pipeline-only workload identity doesn't need scopes for unrelated resource types.

Resource group | Required scopes | Required Resource access
-------------- | --------------- | ------------------------
**Pipelines** (`buildkite_pipeline`, `buildkite_pipeline_schedule`, `buildkite_pipeline_webhook`, `buildkite_pipeline_webhook_trigger`) | `read_organizations`, `read_pipelines`, `write_pipelines`, `read_clusters`, `read_teams`, `read_pipeline_templates` (add `write_teams` when setting `default_team_id` or `teams`) | **Pipelines** (**All** to create, **Selected** for existing), **Clusters** (target cluster), and **Teams** (assigned teams)
**Pipeline templates** (`buildkite_pipeline_template`) | `read_organizations`, `read_pipeline_templates`, `write_pipeline_templates` | **Pipelines** (**All**)
**Organization rules** (`buildkite_organization_rule`) | `read_organizations`, `read_rules`, `write_rules`, `read_pipelines`, `write_pipelines`, `read_clusters`, `read_teams`, `read_pipeline_templates` | **Pipelines** (source and target) and **Clusters** (their clusters)
**Clusters, queues, agent tokens, and cache registries** (`buildkite_cluster`, `buildkite_cluster_queue`, `buildkite_cluster_default_queue`, `buildkite_cluster_agent_token`, `buildkite_cluster_cache_registry`, `buildkite_cluster_maintainer`, `buildkite_cluster_agent_image`) | `read_organizations`, `read_clusters`, `write_clusters` | **Clusters** (**All** to create clusters, **Selected** for existing; add **Teams** for team maintainers)
**Cluster secrets** (`buildkite_cluster_secret`) | `read_secrets_details`, `write_secrets` | **Clusters** (target cluster)
**Teams and assignments** (`buildkite_team`, `buildkite_pipeline_team`, `buildkite_test_suite_team`, `buildkite_team_registry`) | `read_organizations`, `read_teams`, `write_teams` (plus `read_pipelines`, `read_suites`, or `read_registries` for assignments) | **Teams** (**All** to create teams, **Selected** for existing) plus matching **Pipelines**, **Test suites**, or **Package registries**
**Buildkite Test Engine** (`buildkite_test_suite`, `buildkite_test_suite_workflow`) | `read_suites`, `write_suites`, `read_teams` (add `write_teams` when changing `team_owner_id`) | **Test suites** (**All** to create, **Selected** for existing) and **Teams** (owning teams)
**Buildkite Package Registries** (`buildkite_registry`) | `read_registries`, `write_registries`, `delete_registries` | **Package registries** (**All** to create, **Selected** for existing; add **Teams** when teams are enabled)
**Workload identities** (`buildkite_workload_identity`) | `read_workload_identities`, `write_workload_identities`, `delete_workload_identities` | **Workload identities** (**All** to create, **Selected** for existing)
**Organization settings, banners, memberships, and notifications** (`buildkite_organization`, `buildkite_organization_pipeline_settings`, `buildkite_organization_banner`, `buildkite_organization_membership`, `buildkite_notification_service`) | `read_organizations`, `write_organizations`, `read_organization_settings`, `write_organization_settings`, `read_organization_invitations`, `write_organization_invitations`, `read_notification_services`, `write_notification_services`, `read_user` | Not filtered by **Resource access** (add **Teams** when inviting members into teams)
**Data sources** (`data.buildkite_*`) | Matching `read_*` scope (`data.buildkite_pipeline` also requires `write_pipelines`, `read_clusters`, `read_teams`, and `read_pipeline_templates`; `data.buildkite_organization` requires `read_organization_settings` for IP allowlists and team settings) | Matching **Resource access** for that resource type
{: class="responsive-table"}

If a token lacks a required scope during refresh, Terraform reports an error rather than treating the resource as deleted, preserving your Terraform state.

## Unsupported Terraform resources

The following Terraform resources cannot be managed with a workload identity token:

- `buildkite_team_member`: Team member mutations aren't available to workload tokens.
- `buildkite_agent_token`: Unclustered agent tokens aren't supported. Use `buildkite_cluster_agent_token` instead.
- `buildkite_portal`: Creating, updating, or deleting portals requires `write_portals`, which isn't available to workload tokens. Reading portals with `data.buildkite_portal` and `data.buildkite_portals` works with `read_portals`.
- Buildkite Releases resources: `read_releases` and `write_releases` aren't available to workload tokens.
- Self-updating `buildkite_workload_identity`: A workload token cannot update the workload identity that minted it (`403 Forbidden`). Use a separate administrative workload identity to manage downstream workload identities.
