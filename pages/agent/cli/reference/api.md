# buildkite-agent api

The Buildkite agent's `api` command lets a job request a short-lived Buildkite API access token. `buildkite-agent api request-token` exchanges an OIDC token for a `bkwi_` workload token using [workload identity federation](/docs/apis/workload-identity-federation), so the job doesn't need a static API access token. To set up the workload identity and use the token in a job, see [Working with Buildkite agents](/docs/apis/workload-identity-federation/buildkite-agents).

This command requires Buildkite agent version `4.23.0` or later.

## Requesting an API access token

<%= render 'agent/cli/help/api_request_token' %>
