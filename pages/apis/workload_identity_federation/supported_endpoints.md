# Supported APIs and scopes

Workload identity tokens (`bkwi_`) work with the [Buildkite REST API](/docs/apis/rest-api), the [Buildkite GraphQL API](/docs/apis/graphql-api), and `packages.buildkite.com`. Each token acts as the workload identity itself rather than as a user or organization administrator.

## How scopes and resource access combine

Every request made with a `bkwi_` token checks both the token's scopes and, for product resources, the workload identity's **Resource access** grants:

- **Missing scope versus missing grant:** Missing a required scope returns `403 Forbidden` on REST and a scope error on GraphQL. Having the scope without **Resource access** omits the record from lists, returns `404 Not Found` on REST, and returns `null` on GraphQL.
- **Creating top-level resources requires All:** Because **Selected** lists existing resource UUIDs, creating a pipeline, cluster, team, test suite, package registry, or workload identity requires **All** access for that resource type.
- **Cross-resource changes check both sides:** Connecting or moving resources across types, such as assigning a pipeline or test suite to a team, moving a pipeline between clusters, adding a team as a cluster maintainer, or copying a package between registries, requires access to both resources.

Product area | Resource access row | Available scopes
------------ | ------------------- | ----------------
[Pipelines and builds](#pipelines-and-builds) | **Pipelines** | `read_pipelines`, `write_pipelines`, `read_builds`, `write_builds`, `retry_builds`, `read_job_env`, `read_job_errors`, `read_build_logs`, `write_build_logs`, `read_artifacts`, `write_artifacts`, `read_pipeline_templates`, `write_pipeline_templates`, `read_rules`, `write_rules`
[Agents and clusters](#agents-and-clusters) | **Clusters** | `read_agents`, `write_agents`, `read_clusters`, `write_clusters`, `read_secrets_details`, `write_secrets`
[Teams](#teams) | **Teams** | `read_teams`, `write_teams`
[Buildkite Test Engine](#test-engine) | **Test suites** | `read_suites`, `write_suites`, `read_test_plan`, `write_test_plan`, `read_test_pool`
[Buildkite Package Registries](#package-registries) | **Package registries** | `read_registries`, `write_registries`, `delete_registries`, `read_packages`, `write_packages`, `delete_packages`
[Workload identities](#workload-identities) | **Workload identities** | `read_workload_identities`, `write_workload_identities`, `delete_workload_identities`
[Organization administration](#organization-administration) | Not filtered by **Resource access** | `read_organizations`, `write_organizations`, `read_organization_settings`, `write_organization_settings`, `read_organization_member_security_settings`, `read_organization_sso`, `read_organization_api_access_tokens`, `revoke_organization_api_access_tokens`, `read_notification_services`, `write_notification_services`, `read_audit_events`, `read_organization_invitations`, `write_organization_invitations`, `read_api_request_logs`, `read_organization_repository_connections`, `read_portals`, `read_user`
{: class="responsive-table"}

Configure these settings in **Resource access** and **Scopes** when you [create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity). To use workload tokens with infrastructure as code, see [Working with Terraform](/docs/apis/workload-identity-federation/terraform).

## GraphQL API

Workload identity tokens call the [Buildkite GraphQL API](/docs/apis/graphql-api) without the `graphql` scope, which isn't available to workload identities. Instead, Buildkite checks the required scope of each selected field and mutation against the token's own scopes, and filters records through **Resource access**. Schema introspection queries always work.

Keep three GraphQL behaviors in mind:

- **Interface and union fragments:** On queries that return an interface or union, such as `node(id:)`, `nodes(ids:)`, or `AuditSubject.node`, Buildkite checks scopes only for the concrete type returned. Records outside the token's **Resource access** resolve to `null` without a scope error. Selecting fields directly on `Node` without a concrete type fragment isn't supported, except `__typename`.
- **Mutations check every selected field up front:** If any field in a mutation or its payload lacks a required scope, Buildkite rejects the request before running the mutation.
- **Cached total counts:** `Organization.agents.count` and `Team` resource counts (`pipelines.count`, `registries.count`, `suites.count`) return cached organization-wide or team-wide totals rather than filtering by the token's grants.

## Pipelines and builds

With **Pipelines** access, a token can manage granted pipelines in Buildkite Pipelines (including schedules, webhook triggers, and rules), create and manage builds, annotations, and jobs, read job environment variables and errors, and read or delete job logs (`write_build_logs`) and artifacts (`write_artifacts`). See the [Pipelines](/docs/apis/rest-api/pipelines), [Builds](/docs/apis/rest-api/builds), and [Jobs](/docs/apis/rest-api/jobs) API references.

Limits:

- **Creating pipelines and managing templates:** Creating pipelines, creating or editing [pipeline templates](/docs/pipelines/governance/templates), and calling the REST pipeline templates endpoints require **All** pipeline access. On GraphQL, `read_pipeline_templates` can read available templates on granted pipelines without **All** access.
- **Clusters, teams, and rules:** Creating a pipeline in a non-default cluster requires access to that cluster, and moving a pipeline between clusters requires access to both clusters. Assigning teams requires access to those teams. Rules are visible and editable only when both the source and target pipelines are granted.
- **Pipeline visibility:** Changing a pipeline between private and public (or creating a public pipeline) requires `write_pipelines`, public pipelines enabled for your organization, and **Members can change pipeline visibility** enabled (off by default).
- **Retries, unblocks, and reprioritization:** Rebuilds and job retries, including trigger job retries, reach only granted pipelines and cannot rebuild merge queue builds. A token cannot unblock a job as another user, unblock a step restricted to specific teams, or reprioritize jobs in a cluster that restricts reprioritization to maintainers.

## Agents and clusters

With **Clusters** access, a token can manage granted clusters (including queues, agent tokens, cache registries, maintainers, and [Buildkite secrets](/docs/pipelines/security/secrets/buildkite-secrets)), and read, pause, resume, and stop agents connected to those queues. See the [Clusters](/docs/apis/rest-api/clusters) and [Agents](/docs/apis/rest-api/agents) API references.

Limits:

- **Creating clusters:** Requires **All** cluster access.
- **Cluster secrets:** `read_secrets_details` and `write_secrets` manage secret metadata, creation, updates, rotation, deletion, and GitHub Actions secret migrations in granted clusters, without returning secret values. Secrets outside clusters aren't accessible.
- **Maintainers and unclustered agents:** Adding a team maintainer requires access to both the cluster and the team. Workload identities cannot be added as cluster maintainers, and cluster grants never include unclustered agents.

## Teams

With **Teams** access, a token can read granted teams, their visible members, and their pipeline, test suite, and package registry assignments (filtered to resources the token can also reach). With `write_teams`, a token can update and delete granted teams, and manage team assignments for granted pipelines, test suites, and package registries. See the [Teams API](/docs/apis/rest-api/teams) reference.

Limits:

- **Creating teams:** Requires **All** team access.
- **Membership and team settings:** A token cannot enable teams for the organization, add or remove team members, or grant a team permission to manage pipeline templates.

## Test Engine

With **Test suites** access, a token can read runs, tests, test plans, suite API tokens, and workflow webhook endpoints in Buildkite Test Engine (`read_suites`, `read_test_plan`, `read_test_pool`), update and delete suites, manage workflows, and mute or skip tests (`write_suites`), and create test plans (`write_test_plan`). Reading a suite's API token with `read_suites` lets the workload upload test results to that suite. See the [Suites API](/docs/apis/rest-api/test-engine/suites) reference.

Limits:

- **Creating suites and team assignments:** Creating a test suite requires **All** test suite access, plus team access for each assigned team when teams are enabled. Updating team assignments requires access to both the suite and the team.
- **Build and pipeline queries:** Reading Test Engine data through a build or pipeline, such as build test runs or [Test Scheduler](/docs/pipelines/configure/tests/bktec/installing-and-using-the-client#run-tests-with-test-scheduler) test pools, also requires access to the build's pipeline.

## Package Registries

With **Package registries** access, a token can manage granted registries and their registry tokens in Buildkite Package Registries (`read_registries`, `write_registries`, `delete_registries`), and list, read, publish, copy, and delete packages (`read_packages`, `write_packages`, `delete_packages`). Package clients such as `npm`, `pip`, and Docker can also authenticate directly to `packages.buildkite.com` with the `bkwi_` token. See the [Registries API](/docs/apis/rest-api/package-registries/registries) reference.

Limits:

- **Creating registries and copying packages:** Creating a registry requires **All** package registry access, plus at least one granted team when teams are enabled. Copying a package between registries requires access to both registries.

## Workload identities

With **Workload identities** access, a token can list, read, update, and delete granted workload identities through the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities). Workload identities are managed through REST only.

Limits:

- **Creating workload identities:** Requires **All** workload identity access and `write_workload_identities`. A token with **All** access can create and update other workload identities with broader scopes or resource access than its own token holds, so treat it like administrator access.
- **No self-updates:** A workload identity token can read or delete its own workload identity, but cannot update itself (`403 Forbidden`).

## Organization administration

Organization administration scopes act across your entire Buildkite organization without filtering by **Resource access**:

- **Members and invitations:** Read, update roles for, and remove members (`read_organizations`, `write_organizations`), and list, create, resend, or revoke invitations (`read_organization_invitations`, `write_organization_invitations`).
- **Settings and notifications:** Read and update API, browser, and pipeline settings, system banners, the security contact, and member two-factor authentication (2FA) enforcement (`read_organization_settings`, `write_organization_settings`), and manage notification services (`read_notification_services`, `write_notification_services`). Unlike a user token, a workload token doesn't need personal 2FA to toggle member 2FA enforcement or a verified email address to send invitations.
- **GraphQL security auditing:** On GraphQL, inspect member 2FA and password status (`read_organization_member_security_settings`), read single sign-on (SSO) providers and member authorizations (`read_organization_sso`), and audit or revoke personal API access tokens in the organization (`read_organization_api_access_tokens`, `revoke_organization_api_access_tokens`).
- **Logs, connections, and metadata:** Read the audit log (`read_audit_events`), export API request logs (`read_api_request_logs`), read repository connections (`read_organization_repository_connections`), read portals (`read_portals`), and read the workload identity's backing user (`read_user`).

Limits:

- **Invitation teams and last administrator:** Inviting someone into teams requires **Teams** access to each listed team. A token cannot demote or remove the organization's last administrator, and cannot create, update, or delete portals.

<a id="access-that-outlives-the-token"></a>

## Access that outlives a token

Disabling or deleting a workload identity, or letting a `bkwi_` token expire, immediately stops API and `packages.buildkite.com` requests made with that token. Credentials, automation, and access that the token created or read while active remain until you revoke, rotate, or delete them:

- **Agent tokens and cluster secrets:** Agent tokens (`write_clusters`) keep authenticating agents, and secrets (`write_secrets`) keep their stored values.
- **Registry and test suite tokens:** Registry tokens (`write_registries`) don't expire automatically, and test suite API tokens (`read_suites`) work until regenerated in suite settings.
- **Workload identities:** Other workload identities created or updated (`write_workload_identities`) stay active until disabled or deleted.
- **Schedules, triggers, and workflows:** Pipeline schedules and triggers (`write_pipelines`) keep starting builds, and test suite workflows (`write_suites`) keep sending notifications.
- **Maintainers and invited members:** Cluster maintainers (`write_clusters`) and invited organization members (`write_organization_invitations`) keep their access.

Grant these scopes only to trusted workloads, and review those resources if a workload is compromised.

<a id="unsupported-apis-and-scopes"></a>

## Unsupported operations

The following features and operations aren't available to workload identity tokens:

- Secrets outside clusters and Buildkite Releases (`read_releases`, `write_releases`)
- Creating, updating, or deleting portals (`write_portals`)
- Unclustered agents and unclustered agent tokens (`agentToken*`)
- Adding, updating, or removing team members (`teamMember*`)
- Creating, updating, enabling, disabling, or deleting SSO providers (`ssoProvider*`), and reading `APIApplication` or personal `APIAccessToken` objects
- User-personal GraphQL fields and mutations, such as `viewer`, TOTP configuration, notice dismissals, pipeline favorites, and saved GraphQL snippets
