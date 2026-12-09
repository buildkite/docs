# Supported APIs and scopes

A workload identity's `bkwi_` token works with a defined subset of the [Buildkite REST API](/docs/apis/rest-api) (and `packages.buildkite.com` for package clients), acting as the workload identity itself rather than a person or organization administrator. This page explains how scopes and resource access combine, what tokens can do in each product area, and which changes stay active after a token expires.

## How scopes and resource access combine

Every REST API request made with a `bkwi_` token passes through two checks—first the endpoint's token scope, and then (for product resources) the workload identity's **Resource access** grants:

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/supported_endpoints/scopes-and-resource-access.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "scopes-and-resource-access.png", width: 1658/2, height: 1216/2, alt: "Flowchart showing a REST API request checked first for the required token scope (returning 403 Forbidden if missing), then branching between organization-wide scopes (allowed across the organization) and resource-scoped endpoints (checked against Resource access, returning 404 Not Found when not granted)", class: "no-decoration" %>

Keep three rules in mind when designing a workload identity's permissions:

- **Missing scope vs missing grant:** Missing a required scope returns `403 Forbidden`. Having the scope while lacking **Resource access** omits the record from list endpoints and returns `404 Not Found` when fetched directly.
- **Creating top-level resources requires `All`:** Because a **Selected** grant only lists existing resource UUIDs, creating a new pipeline, cluster, team, test suite, or package registry requires **All** access for that resource type.
- **Cross-resource changes check both grants:** Operations that connect two resources—such as assigning a pipeline or test suite to a team, moving a pipeline between clusters, adding a team as a cluster maintainer, or copying a package between registries—require **Resource access** to both sides.

Product area | Resource access row | Available scopes
------------ | ------------------- | ----------------
[Pipelines and builds](#pipelines-and-builds) | **Pipelines** | `read_pipelines`, `write_pipelines`, `read_builds`, `write_builds`, `retry_builds`, `read_job_env`, `read_job_errors`, `read_build_logs`, `write_build_logs`, `read_artifacts`, `write_artifacts`, `read_pipeline_templates`, `write_pipeline_templates`, `read_rules`, `write_rules`
[Agents and clusters](#agents-and-clusters) | **Clusters** | `read_agents`, `write_agents`, `read_clusters`, `write_clusters`, `read_secrets_details`, `write_secrets`
[Teams](#teams) | **Teams** | `read_teams`, `write_teams`
[Buildkite Test Engine](#test-engine) | **Test suites** | `read_suites`, `write_suites`, `read_test_plan`, `write_test_plan`, `read_test_pool`
[Buildkite Package Registries](#package-registries) | **Package registries** | `read_registries`, `write_registries`, `delete_registries`, `read_packages`, `write_packages`, `delete_packages`
[Organization administration](#organization-administration) | Not filtered by **Resource access** | `read_organizations`, `write_organizations`, `read_organization_settings`, `write_organization_settings`, `read_notification_services`, `write_notification_services`, `read_audit_events`, `read_organization_invitations`, `write_organization_invitations`, `read_api_request_logs`, `read_organization_repository_connections`, `read_portals`, `read_user`
{: class="responsive-table"}

Configure these settings in **Resource access** and **Scopes** when you [create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity).

## Pipelines and builds

With **Pipelines** access, a token can manage granted pipelines in Buildkite Pipelines—including their schedules, webhook triggers, and rules—create and manage builds, annotations, and jobs, read job environment variables and errors, and read or delete job logs (`write_build_logs`) and artifacts (`write_artifacts`). For endpoint parameters and payloads, see the [Pipelines](/docs/apis/rest-api/pipelines), [Builds](/docs/apis/rest-api/builds), and [Jobs](/docs/apis/rest-api/jobs) API references.

Plan for these boundaries:

- **Creating pipelines and managing templates:** Creating a pipeline and reading or managing [pipeline templates](/docs/pipelines/governance/templates) require **All** pipeline access, because templates and new pipelines reach beyond any fixed selection.
- **Clusters, teams, and rules:** Creating a pipeline in a non-default cluster requires access to that cluster, and moving an existing pipeline to another cluster requires access to both the current and target clusters. Assigning a pipeline to teams requires access to those teams. Rules are visible and editable only when both the source and target pipelines are in the token's pipeline access.
- **Pipeline visibility:** Changing a pipeline between private and public (or creating a public pipeline) requires `write_pipelines`, and requires your Buildkite organization both to allow public pipelines and to enable **Members can change pipeline visibility** (which is off by default).
- **Retries, unblocks, and reprioritization:** Rebuilds and job retries—including retries of trigger jobs—only reach pipelines within the token's access, and can't rebuild merge queue builds. A token can't unblock a job on behalf of another user, unblock a step restricted to specific teams, or reprioritize jobs in a cluster that restricts reprioritization to cluster maintainers.

## Agents and clusters

With **Clusters** access, a token can manage granted clusters—including their queues, agent tokens, cache registries, maintainers, and [Buildkite secrets](/docs/pipelines/security/secrets/buildkite-secrets)—and read, pause, resume, and stop agents connected to those clusters' queues. For endpoint details, see the [Clusters](/docs/apis/rest-api/clusters) and [Agents](/docs/apis/rest-api/agents) API references.

Plan for these boundaries:

- **Creating clusters:** Creating a new cluster requires **All** cluster access.
- **Cluster secrets:** With `read_secrets_details` and `write_secrets`, a token can list, inspect metadata for, create, update, rotate, and delete secrets in granted clusters (and start GitHub Actions secret migrations into them), including secrets whose access policy restricts them to pipelines outside the token's pipeline access. Secret values are never returned. Secrets outside clusters aren't accessible.
- **Cluster maintainers:** Adding a team as a cluster maintainer requires access to both the cluster and that team (including secret teams when selected or under **All** team access). Adding a user maintainer can target any member of your Buildkite organization, except a workload identity.
- **Unclustered agents:** Cluster grants never include unclustered agents.

## Teams

With **Teams** access, a token can read granted teams, their visible members, and their pipeline, test suite, and package registry assignments (filtered to pipelines, suites, and registries the token can also reach). With `write_teams`, the token can update and delete granted teams, and create, update, or remove assignments for granted pipelines and test suites. For endpoint details, see the [Teams API](/docs/apis/rest-api/teams) reference.

Plan for these boundaries:

- **Creating teams:** Creating a new team requires **All** team access.
- **Team membership and enabling teams:** A token can't enable teams for your Buildkite organization, and can't add, update, or remove team members.

## Test Engine

With **Test suites** access, a token can work with granted suites in Buildkite Test Engine: read runs, tests, test plans, suite API tokens, and workflow webhook endpoints (`read_suites`, `read_test_plan`, `read_test_pool`), update and delete suites, manage their workflows, and mute or skip tests (`write_suites`), and create test plans (`write_test_plan`). Reading a suite's API token with `read_suites` allows the workload to upload test results to that suite. For endpoint details, see the [Suites API](/docs/apis/rest-api/test-engine/suites) reference.

Plan for these boundaries:

- **Creating suites and team assignments:** Creating a test suite requires **All** test suite access, and when teams are enabled in your Buildkite organization, every team assigned to the new suite must be in the token's team access. Changing a suite's team assignments requires access to both the suite and the team.
- **Build and pipeline queries:** Endpoints that read Test Engine data through a build or pipeline—such as build test runs or [Test Scheduler](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client#run-tests-with-test-scheduler) test pools—require access to both the test suite and the build's pipeline.

## Package Registries

With **Package registries** access, a token can manage granted registries and their registry tokens in Buildkite Package Registries (`read_registries`, `write_registries`, `delete_registries`), and list, read, publish, copy, and delete their packages (`read_packages`, `write_packages`, `delete_packages`). Native package clients such as `npm`, `pip`, and Docker can also authenticate directly to `packages.buildkite.com` with the `bkwi_` token, subject to the same scopes and registry access. For endpoint details, see the [Registries API](/docs/apis/rest-api/package-registries/registries) reference.

Plan for these boundaries:

- **Creating registries:** Creating a registry requires **All** package registry access, and when teams are enabled in your Buildkite organization, at least one assigned team in the token's team access.
- **Copying packages:** Copying a package into another registry requires access to both the source and destination registries.

## Organization administration

Organization administration scopes act across your whole Buildkite organization and aren't narrowed by **Resource access**:

- **Members and invitations:** Read, update roles for, and remove organization members (`read_organizations`, `write_organizations`), and list, create, or revoke organization invitations (`read_organization_invitations`, `write_organization_invitations`).
- **Settings and notifications:** Read and update API, browser, and pipeline settings, system banners, the security contact, and member two-factor authentication (2FA) enforcement (`read_organization_settings`, `write_organization_settings`), and manage notification services (`read_notification_services`, `write_notification_services`). Unlike a human administrator, a workload token doesn't need personal 2FA to toggle member 2FA enforcement or a verified email address to send invitations.
- **Logs, connections, and metadata:** Read the audit log (`read_audit_events`), create and download API request log exports (`read_api_request_logs`), read repository connections (`read_organization_repository_connections`), read portals (`read_portals`), and inspect the workload identity's own backing user (`read_user`).

Plan for these boundaries:

- **Organization-wide blast radius:** Because **Resource access** doesn't filter these scopes, a token holding them can view or modify organization-wide configuration affecting pipelines, teams, and clusters outside its grants. Grant them only to dedicated administrative workloads.
- **Invitation team checks and last admin protection:** When an invitation assigns the invitee to teams, every listed team must still be in the token's **Teams** access. A token can't demote or remove the organization's only remaining administrator, and can't create, update, or delete portals.

<a id="access-that-outlives-the-token"></a>

## Access that outlives a token

Disabling or deleting a workload identity—or letting a `bkwi_` token expire—immediately stops direct API and `packages.buildkite.com` calls made with that token. However, credentials, automation, and memberships that the token created or read while active stay in place until you revoke, delete, or rotate them separately:

<!-- The diagram is rendered from images/docs/apis/workload_identity_federation/supported_endpoints/access-that-outlives-token.mmd. Edit that Mermaid file and regenerate the PNG instead of editing the PNG directly. -->

<%= image "access-that-outlives-token.png", width: 1300/2, height: 924/2, alt: "Diagram contrasting direct bkwi_ API and package calls, which stop immediately when the token expires or the identity is disabled, against created credentials, automation, and member or team access that stay active until removed", class: "no-decoration" %>

- **Agent tokens and secrets:** Agent tokens created with `write_clusters` keep authenticating agents (which can pick up jobs from any pipeline using that cluster), and secrets created, updated, or rotated with `write_secrets` keep their stored values and policies.
- **Registry and test suite tokens:** Registry tokens created with `write_registries` don't expire automatically, and test suite API tokens read with `read_suites` stay valid until regenerated in the suite's settings.
- **Scheduled builds, triggers, and workflows:** Pipeline schedules and triggers (`write_pipelines`) keep creating builds, and test suite workflows (`write_suites`) keep firing notifications.
- **Maintainers and invited users:** Users and teams added as cluster maintainers (`write_clusters`) and people invited to the organization (`write_organization_invitations`) keep their access.

Grant `write_clusters`, `write_secrets`, `write_pipelines`, `read_suites`, `write_suites`, `write_registries`, and `write_organization_invitations` only to workloads you trust with durable access, and audit those resources if a workload is compromised.

## Unsupported APIs and scopes

Workload identity tokens can't manage workload identities (`read_workload_identities`, `write_workload_identities`, `delete_workload_identities`), access secrets outside clusters, or manage releases. [GraphQL API](/docs/apis/graphql-api) access for workload identity tokens is behind a separate feature flag and isn't available by default.
