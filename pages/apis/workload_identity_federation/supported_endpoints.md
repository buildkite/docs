# Supported APIs and scopes

Workload identity tokens (`bkwi_`) support fine-grained scopes and resource access across the [Buildkite REST API](/docs/apis/rest-api), the [Buildkite GraphQL API](/docs/apis/graphql-api), and [Buildkite Package Registries](/docs/package-registries) (`packages.buildkite.com`). Unlike user tokens, workload tokens don't use a separate `graphql` scope: Buildkite checks the same fine-grained scopes and **Resource access** grants on both REST and GraphQL.

## How access works

A token needs both the required scope and **Resource access** to the target resource. Missing a scope returns `403 Forbidden` (or a GraphQL scope error), while missing **Resource access** omits the record from lists, returns `404 Not Found` on REST, and returns `null` on GraphQL. Creating a new top-level resource requires **All** access for that resource type, and connecting two resources (such as assigning a pipeline to a team or moving a pipeline between clusters) requires access to both.

<a id="graphql-api"></a>

Product area | Resource access | Scopes
------------ | --------------- | ------
[Pipelines and builds](#pipelines-and-builds) | **Pipelines** | `read_pipelines`, `write_pipelines`, `read_builds`, `write_builds`, `retry_builds`, `read_job_env`, `read_job_errors`, `read_build_logs`, `write_build_logs`, `read_artifacts`, `write_artifacts`, `read_pipeline_templates`, `write_pipeline_templates`, `read_rules`, `write_rules`
[Agents and clusters](#agents-and-clusters) | **Clusters** | `read_agents`, `write_agents`, `read_clusters`, `write_clusters`, `read_secrets_details`, `write_secrets`
[Teams](#teams) | **Teams** | `read_teams`, `write_teams`
[Buildkite Test Engine](#test-engine) | **Test suites** | `read_suites`, `write_suites`, `read_test_plan`, `write_test_plan`, `read_test_pool`
[Buildkite Package Registries](#package-registries) | **Package registries** | `read_registries`, `write_registries`, `delete_registries`, `read_packages`, `write_packages`, `delete_packages`
[Workload identities](#workload-identities) | **Workload identities** | `read_workload_identities`, `write_workload_identities`, `delete_workload_identities`
[Organization administration](#organization-administration) | Not filtered by **Resource access** | `read_organizations`, `write_organizations`, `read_organization_settings`, `write_organization_settings`, `read_organization_member_security_settings`, `read_organization_sso`, `read_organization_api_access_tokens`, `revoke_organization_api_access_tokens`, `read_notification_services`, `write_notification_services`, `read_audit_events`, `read_organization_invitations`, `write_organization_invitations`, `read_api_request_logs`, `read_organization_repository_connections`, `read_portals`, `read_user`
{: class="responsive-table"}

Configure these settings when you [create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity). To manage resources with infrastructure as code, see [Working with the Buildkite Terraform provider](/docs/apis/workload-identity-federation/terraform).

## Pipelines and builds

Manage granted pipelines in Buildkite Pipelines (including schedules, triggers, and rules), create and manage builds, annotations, and jobs, and read or delete job logs and artifacts. Creating pipelines and managing [pipeline templates](/docs/pipelines/governance/templates) require **All** pipeline access. See the [Pipelines](/docs/apis/rest-api/pipelines), [Builds](/docs/apis/rest-api/builds), and [Jobs](/docs/apis/rest-api/jobs) API references.

## Agents and clusters

Manage granted clusters (including queues, agent tokens, cache registries, maintainers, and [Buildkite secrets](/docs/pipelines/security/secrets/buildkite-secrets)), and read, pause, resume, or stop agents connected to those queues. Creating clusters requires **All** cluster access, and unclustered agents aren't included. See the [Clusters](/docs/apis/rest-api/clusters) and [Agents](/docs/apis/rest-api/agents) API references.

## Teams

Read and manage granted teams and their pipeline, test suite, and package registry assignments when both sides are granted. Creating teams requires **All** team access, and tokens cannot add or remove team members. See the [Teams API](/docs/apis/rest-api/teams) reference.

## Test Engine

Manage granted suites in Buildkite Test Engine, including runs, tests, workflows, test plans, and suite API tokens for uploading results. Creating suites requires **All** test suite access, and build-scoped test queries also require access to the build's pipeline. See the [Suites API](/docs/apis/rest-api/test-engine/suites) reference.

## Package Registries

Manage granted registries, registry tokens, and packages in Buildkite Package Registries, and authenticate package clients (`npm`, `pip`, Docker, and others) directly to `packages.buildkite.com`. Creating registries requires **All** package registry access. See the [Registries API](/docs/apis/rest-api/package-registries/registries) reference.

## Workload identities

Manage granted workload identities through the [Workload identities API](/docs/apis/rest-api/organizations/workload-identities). Creating workload identities requires **All** workload identity access (which can grant broader access than the token itself holds), and a workload identity cannot update itself.

## Organization administration

Organization scopes apply across your whole Buildkite organization without filtering by **Resource access**. They cover members and invitations, organization and two-factor authentication (2FA) settings, notification services, single sign-on (SSO) and token auditing on GraphQL, audit logs, API request log exports, repository connections, and portal reads. Grant them only to administrative workloads.

<a id="access-that-outlives-the-token"></a>

## Access that outlives a token

Disabling or deleting a workload identity immediately stops its `bkwi_` tokens from authenticating. Credentials, automation, and access created or read while a token was active (such as agent tokens, cluster secrets, registry tokens, test suite API tokens, other workload identities, schedules, workflows, maintainers, and invited members) stay active until you revoke, rotate, or delete them.

<a id="unsupported-apis-and-scopes"></a>

## Unsupported operations

Secrets outside clusters, Buildkite Releases, portal writes, unclustered agent tokens, team member changes, SSO provider writes, and user-personal settings aren't supported.
