# Supported APIs and scopes

<a id="graphql-api"></a>

Workload identity tokens (`bkwi_`) support fine-grained [API scopes](/docs/apis/managing-api-tokens#token-scopes) and resource access across the [Buildkite REST API](/docs/apis/rest-api), the [Buildkite GraphQL API](/docs/apis/graphql-api), and [Buildkite Package Registries](/docs/package-registries). Unlike user tokens, workload tokens don't use a separate `graphql` scope: Buildkite checks the same fine-grained scopes and **Resource access** grants on both REST and GraphQL.

## How access works

Every API request checks both the token's scopes and, for product resources, the workload identity's **Resource access**. Missing a required scope returns `403 Forbidden` on REST or a GraphQL scope error. Having the scope without **Resource access** omits the resource from lists, returns `404 Not Found` on REST, and returns `null` on GraphQL.

Creating a new top-level resource requires **All** access for that resource type, because **Selected** access only covers existing resources chosen in advance. For example, creating a new pipeline requires **All** pipeline access, and creating a new cluster requires **All** cluster access.

Operations that connect or move resources across types check **Resource access** on both sides. For example, assigning a pipeline to a team requires access to both the pipeline and the team, and moving a pipeline between clusters requires access to both clusters.

<a id="organization-administration"></a>

## Restrictions by area

All scopes selectable on a workload identity work across granted resources, subject to these area-specific limits:

Area | Resource access | Restrictions and exceptions
---- | --------------- | ---------------------------
Buildkite Pipelines | **Pipelines** | Creating pipelines and managing [pipeline templates](/docs/pipelines/governance/templates) require **All** pipeline access. Tokens cannot unblock steps restricted to specific teams, unblock jobs as another user, or reprioritize jobs when a cluster restricts reprioritization to maintainers.
Agents and clusters | **Clusters** | Creating clusters requires **All** cluster access. Unclustered agents and unclustered agent tokens aren't supported, and cluster secret values are never returned.
Teams | **Teams** | Creating teams requires **All** team access. Tokens can manage resource assignments when both sides are granted, but cannot enable teams or add, update, or remove team members.
Buildkite Test Engine | **Test suites** | Creating test suites requires **All** test suite access. `read_suites` can read a granted suite's API token to upload test results, and build-scoped test queries also require access to the build's pipeline.
Buildkite Package Registries | **Package registries** | Creating registries requires **All** package registry access (plus a granted team when teams are enabled), and copying a package between registries requires access to both.
Workload identities | **Workload identities** | Managed through REST only. Creating identities requires **All** workload identity access. `write_workload_identities` can create or update granted identities with broader access than the token itself holds, and a workload identity cannot update itself.
Organization administration | Not filtered by **Resource access** | Organization scopes (members, invitations, organization and two-factor authentication (2FA) settings, notification services, GraphQL single sign-on (SSO) and token auditing, audit logs, API request log exports, repository connections, and portal reads) apply across the whole Buildkite organization. Inviting members into teams still requires **Teams** access to those teams, and tokens cannot remove the last administrator.

<a id="access-that-outlives-the-token"></a>

## Access that outlives a token

Disabling or deleting a workload identity immediately stops its `bkwi_` tokens from authenticating. Agent tokens, cluster secrets, registry tokens, test suite API tokens, workload identities, build schedules, test workflows, maintainers, and invited members created or read while a token was active remain until you revoke, rotate, or delete them.

<a id="unsupported-apis-and-scopes"></a>

## Unsupported operations

Secrets outside clusters, Buildkite Releases, creating or updating portals or SSO providers, unclustered agent tokens, team member changes, and user-personal settings aren't supported.
