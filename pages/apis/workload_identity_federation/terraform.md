# Working with Terraform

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

[Create a workload identity](/docs/apis/workload-identity-federation/buildkite-agents#create-the-workload-identity) using the **Buildkite Agents** preset, and grant **Resource access** and **Scopes** for the resources your Terraform configuration manages (see [Supported APIs and scopes](/docs/apis/workload-identity-federation/supported-endpoints)). Creating new top-level resources requires **All** access for that resource type.

In `pipeline.yml`, exchange an agent OIDC token into `BUILDKITE_API_TOKEN` and run Terraform:

```yaml
steps:
  - label: "Apply Buildkite Terraform"
    key: "terraform-apply"
    env:
      BUILDKITE_CLIENT_ID: "YOUR_CLIENT_ID"
      BUILDKITE_AUDIENCE: "YOUR_OIDC_AUDIENCE"
    command: |
      OIDC_TOKEN="$$(buildkite-agent oidc request-token \
        --audience "$$BUILDKITE_AUDIENCE")"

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
