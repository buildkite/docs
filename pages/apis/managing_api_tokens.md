# Managing API access tokens

Buildkite API access tokens are issued to individual Buildkite user accounts, not Buildkite organizations.

## Creating and editing API access tokens

You can [create](#creating-and-editing-api-access-tokens-create-an-api-access-token) and [edit](#creating-and-editing-api-access-tokens-edit-an-existing-api-access-token) API access tokens through your **Personal Settings**.

> 📘
> You'll need to be a member of a Buildkite organization to generate and use an API access token with this organization. This is especially important for contributors to public and open-source projects.
> Once API access tokens have been created within a Buildkite organization, Buildkite organization administrators can use the [API Access Audit](#auditing-tokens) page to view and manage all such tokens that have been created within it.

### Create an API access token

> 📘 The **Public Key** credential type is currently available in preview and only appears after Buildkite enables it for your organization. Contact [Buildkite support](mailto:support@buildkite.com) to request access.

To create a new API access token:

1. Select **Personal Settings** in the global navigation > [**API Access Tokens**](https://buildkite.com/user/api-access-tokens) to open its page.
1. Select **New API Access Token**.

    If prompted, enter your password in the **Confirm Password** field.
1. Enter an appropriate **Description** for your new API access token. Under **Credential Type**, select **Token** (the default) for standard bearer token authentication, or **Public Key** (preview) to register your own RSA public key. For **Public Key** setup instructions, see [Public key authentication](/docs/apis/rest-api#authentication-public-key).
1. Ensure the appropriate Buildkite organization is selected in **Organization Access**. This organization is the one that your API access token will have access to and operate within.

    **Note:** Your most recently used Buildkite organization is automatically selected from this list. An organization with an ended evaluation trial and no plan selected can still appear in this list. The API omits it. Adding token scopes doesn't change that. See [Organizations API](/docs/apis/rest-api/organizations).
1. If you selected **Token** as the credential type, select an appropriate **Token Expiry** duration.
1. Select from the appropriate **REST API Scopes** or **GraphQL API** permission, or both. Learn more about these in [Token scopes](#token-scopes).
1. To restrict which network addresses your new API access token can operate from, specify these addresses in the **Allowed IP Addresses** field, using [CIDR notation](https://en.wikipedia.org/wiki/Classless_Inter-Domain_Routing).
1. Select **Create New API Access Token** to create the token, and enter your password again if prompted.

    **Note:** If you selected **Token** as the credential type, copy your new API access token's value from the resulting page, as this is the last time you'll see this value. If you selected **Public Key**, the resulting page confirms that your public key was registered and does not display a bearer token value.

### Edit an existing API access token

To edit an existing API access token:

1. Select **Personal Settings** in the global navigation > [**API Access Tokens**](https://buildkite.com/user/api-access-tokens) to open its page.
1. Select the API access token to edit from the list of existing ones on this page.
1. Edit the required fields as you would when you [created the API access token](#creating-and-editing-api-access-tokens-create-an-api-access-token), as well as its [token scopes](#token-scopes).
1. Select **Update API Access Token** to save your changes.

## Limit a token to specific pipelines

A personal API access token inherits the pipeline permissions of the user who created it. [Token scopes](#token-scopes) determine which operations the token can perform, but you can't restrict the token itself to specific pipelines.

To limit a personal API access token to specific pipelines:

1. Ensure [teams](/docs/platform/team-management/permissions#manage-teams-and-permissions) are enabled for your Buildkite organization.
1. Create a dedicated user without organization administrator permissions.
1. Add the user to a team that has access only to the required pipelines.
1. Remove the user from **Everyone** and any other team that grants broader pipeline access.
1. Log in as the dedicated user and [create an API access token](#creating-and-editing-api-access-tokens-create-an-api-access-token) with the required scopes.

If [**Restrict User API Token Creation**](/docs/apis/rest-api/organizations/api-settings) is enabled, only organization administrators can create personal API access tokens for that organization. This prevents the dedicated user from creating a token.

Organizations on Pro or Enterprise plans can request access to [workload identity federation](/docs/apis/workload-identity-federation), currently in private preview, to grant workloads access to selected pipelines without a dedicated user account.

## Token scopes

When an [API access token is being created or edited](#creating-and-editing-api-access-tokens), define the required **REST API Scopes**, for which you select permissions (**READ**, **WRITE**, **DELETE**) for different Buildkite platform features that this token is granted access to. Each individual combination of these permissions and features is known as a _scope_.

You can also select **Enable GraphQL API access** as an additional scope, noting that this is a full-access option that does not provide any further granular scopes/permission restrictions to Buildkite platform features. To restrict an API access token's scope to individual GraphQL API features, you can do so by implementing [GraphQL API portals](/docs/apis/graphql/portals).

A token's **REST API Scopes** are organized by Buildkite platform feature categories and their individual features. See the relevant tables within this section for details of these features, along with the permission types (**READ**, **WRITE**, **DELETE**) that each of these features provide.

For REST API scopes, you can use the following:

- The **Search** feature allows you to filter the available Buildkite platform features.
- The **Presets** feature allows you to select between all **Read only**, all **Read + Write**, or all **Full Access** (which includes **DELETE**) permissions across all of these Buildkite platform features, regardless of whether or not these features have been filtered using **Search**.

Token scopes are also available to OAuth access tokens, which are issued by the Buildkite platform on behalf of your Buildkite user account for certain processes. However, when these processes occur, while you can select a Buildkite organization you're a member of, which the OAuth token grants access to, the Buildkite platform defines the scopes for these access tokens.

### CLI OAuth token scopes

When you authenticate with `bk auth login`, the [Buildkite CLI](/docs/platform/cli) requests all available REST API scopes by default. The Buildkite platform enforces server-side restrictions. The issued token only grants permissions that your Buildkite user account actually has. The `graphql` scope is excluded from this process due to its unscoped nature.

To restrict the scopes requested during OAuth login, use the `--scopes` flag:

- `--scopes "read_only"` requests only `read_*` scopes (read-only access).
- `--scopes "read_only write_builds"` combines the `read_only` group with an individual scope.
- `--scopes "read_user read_organizations"` requests specific individual scopes.

For organizations that enforce the principle of least privilege, use `--scopes` to issue tokens with only the minimum scopes required. Learn more about the `--scopes` flag in the [`bk auth login` reference](/docs/platform/cli/reference/auth#login-auth).

A token's REST API scopes are granular, and you can select some or all of the following Buildkite platform features and their scopes.

### CI/CD

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Pipelines",
        key: "read_pipelines, write_pipelines",
        description: "List and retrieve details of pipelines—create, update, and delete pipelines.",
        read: true, write: true, delete: false
      },
      {
        name: "Builds",
        key: "read_builds, write_builds",
        description: "List and retrieve details of builds—create new builds.",
        read: true, write: true, delete: false
      },
      {
        name: "Build Logs",
        key: "read_build_logs, write_build_logs",
        description: "Retrieve build logs—delete build logs.",
        read: true, write: true, delete: false
      },
      {
        name: "Job Environment",
        key: "read_job_env",
        description: "Retrieve job environment variables.",
        read: true, write: false, delete: false
      },
      {
        name: "Artifacts",
        key: "read_artifacts, write_artifacts",
        description: "Retrieve build artifacts—delete build artifacts.",
        read: true, write: true, delete: false
      },
      {
        name: "Agents",
        key: "read_agents, write_agents",
        description: "List and retrieve details of agents—stop agents. To register self-hosted agents, use an [agent token](/docs/agent/self-hosted/tokens) instead.",
        read: true, write: true, delete: false
      },
      {
        name: "Clusters",
        key: "read_clusters, write_clusters",
        description: "List and retrieve details of clusters—create, update, and delete clusters.",
        read: true, write: true, delete: false
      },
      {
        name: "Pipeline Templates",
        key: "read_pipeline_templates, write_pipeline_templates",
        description: "List and retrieve details of pipeline templates—create, update, and delete pipeline templates.",
        read: true, write: true, delete: false
      },
      {
        name: "Rules",
        key: "read_rules, write_rules",
        description: "List and retrieve details of rules—create or delete rules.",
        read: true, write: true, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Organization and users

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Organizations",
        key: "read_organizations, write_organizations",
        description: "List and retrieve details of organizations. Remove organization members.",
        read: true, write: true, delete: false
      },
      {
        name: "Organization invitations",
        key: "read_organization_invitations, write_organization_invitations",
        description: "List and retrieve details of organization invitations. Create and revoke organization invitations.",
        read: true, write: true, delete: false
      },
      {
        name: "Organization settings",
        key: "read_organization_settings, write_organization_settings",
        description: "Read and update an organization's API security and pipeline settings, and system banners.",
        read: true, write: true, delete: false
      },
      {
        name: "Repository connections",
        key: "read_organization_repository_connections",
        description: "List and retrieve details of an organization's connected source control integrations.",
        read: true, write: false, delete: false
      },
      {
        name: "Notification services",
        key: "read_notification_services, write_notification_services",
        description: "List and retrieve details of notification services—create, update, delete, enable, and disable notification services.",
        read: true, write: true, delete: false
      },
      {
        name: "Teams",
        key: "read_teams, write_teams",
        description: "List teams—create, update, and delete teams, and enable teams for the organization.",
        read: true, write: true, delete: false
      },
      {
        name: "User",
        key: "read_user",
        description: "Retrieve basic details of the user.",
        read: true, write: false, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Billing

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Usages",
        key: "read_usages",
        description: "Retrieve daily measurements using the [organization billing usage breakdown API](/docs/apis/rest-api/organizations/usages).",
        read: true, write: false, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Audit log

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Audit Log",
        key: "read_audit_events",
        description: "List and retrieve details of [audit log](/docs/platform/audit-log) events (Enterprise plan only).",
        read: true, write: false, delete: false
      },
      {
        name: "API Request Logs",
        key: "read_api_request_logs",
        description: "Create, poll, and download [API request log exports](/docs/apis/rest-api/organizations/api-request-log-exports) (organization administrators only).",
        read: true, write: false, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Spend alerts

Select **READ** under **Spend Alerts** to grant `read_spend_alerts`. This scope lets users with billing permissions [retrieve the organization's spend alert](/docs/apis/rest-api/organizations/spend-alert).

### Security

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Secrets",
        key: "read_secrets_details, write_secrets",
        description: "List and retrieve details about secrets—create, update, and delete secrets.",
        read: true, write: true, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Workload identities

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Workload Identities",
        key: "read_workload_identities, write_workload_identities, delete_workload_identities",
        description: "List and retrieve details of [workload identities](/docs/apis/rest-api/organizations/workload-identities)—create and update workload identities—delete workload identities. A user's token requires an organization administrator. A [workload identity](/docs/apis/workload-identity-federation) token requires **Workload identities** resource access (**All** to create), and cannot update itself.",
        read: true, write: true, delete: true
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

The **Workload Identities** scopes only appear when you belong to a Buildkite organization that has workload identities enabled.

### Test Engine

The scopes below apply to API access tokens. A Buildkite Test Engine suite token has fixed permissions for a single [test suite](/docs/pipelines/configure/tests/test-suites). For example, you can use a suite token to:

- [Upload test results](/docs/pipelines/configure/tests/test-collection/importing-junit-xml)
- Retrieve the suite URL with `GET https://analytics-api.buildkite.com/v1/uploads/metadata`
- [Upload a `TESTOWNERS` file](/docs/pipelines/configure/tests/test-suites/test-ownership#setting-test-ownership) if your plan supports test ownership

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Suites",
        key: "read_suites, write_suites",
        description: "Retrieve suite information—create suites.",
        read: true, write: true, delete: false
      },
      {
        name: "Test Plan",
        key: "read_test_plan, write_test_plan",
        description: "Retrieve test plan information—create test plan.",
        read: true, write: true, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Test Scheduler

The [Test Scheduler API](/docs/apis/rest-api/test-engine/test-scheduler) distributes tests across Buildkite Pipelines jobs using Test Pools. The following scope lets an API access token read these pools and their metrics.

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Test Pools",
        key: "read_test_pool",
        description: "List and retrieve details of Test Scheduler pools and their metrics.",
        read: true, write: false, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

The **Test Pools** scope only appears when you belong to a Buildkite organization that has the Test Scheduler API enabled. The Test Scheduler API is in private preview. To request access, contact Buildkite Support at [support@buildkite.com](mailto:support@buildkite.com).

Writing to Test Scheduler pools requires a job [OIDC token](/docs/apis/rest-api/test-engine/test-scheduler#authentication-oidc-authentication) with the `write_test_pool` scope. API access tokens can't write to pools.

### Packages

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Registries",
        key: "read_registries, write_registries, delete_registries",
        description: "List and retrieve details of registries—create and update registries; delete registries.",
        read: true, write: true, delete: true
      },
      {
        name: "Packages",
        key: "read_packages, write_packages, delete_packages",
        description: "List and retrieve details of packages—create packages, delete packages.",
        read: true, write: true, delete: true
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

### Portals

<table>
  <thead>
    <tr>
      <th style="width:25%">Feature and scopes</th>
      <th style="width:55%">Description</th>
      <th style="width:7%">Read</th>
      <th style="width:7%">Write</th>
      <th style="width:6%">Delete</th>
    </tr>
  </thead>
  <tbody>
    <% [
      {
        name: "Portals",
        key: "read_portals, write_portals",
        description: "List and retrieve details of portals—create, update, and delete portals.",
        read: true, write: true, delete: false
      }
    ].each do |scope| %>
      <tr>
        <td><strong><%= scope[:name] %></strong><br><%= scope[:key].split(", ").map { |k| "<code>#{k}</code>" }.join(", ") %></td>
        <td><%= render_markdown(text: scope[:description]) %></td>
        <td><%= scope[:read] ? "✅" : "" %></td>
        <td><%= scope[:write] ? "✅" : "" %></td>
        <td><%= scope[:delete] ? "✅" : "" %></td>
      </tr>
    <% end %>
  </tbody>
</table>

These scopes apply to the [Portals REST API](/docs/apis/rest-api/portals) endpoints.

## Auditing tokens

Viewing the [**API Access Audit** page](https://buildkite.com/organizations/~/api-access-audit) requires Buildkite organization administrator privileges. You can access this page by selecting **Settings** in the global navigation > **API Access Audit** within the **Audit** section.

All API access tokens that users within your Buildkite organization have created, and currently have access to your organization's data will be listed. The table includes the scopes of each token, how long ago they were created, and how long since they've been used.

From the **API Access Audit** page, navigate through to any token to see more detailed information about its scopes and the most recent request, where you can also [remove a token's access to your Buildkite organization's data](#auditing-tokens-removing-an-organization-from-a-token) if required.

<%= image "all-tokens-view.png", width: 1820/2, height: 1344/2, alt: "Screenshot of the API Access Audit page displaying a list of all tokens" %>

The list of tokens can be filtered by username, scopes, IP address, or whether the user has admin privileges.

 <%= image "filter-graphql-view.png", width: 1792/2, height: 1202/2, alt: "Screenshot of the API Access Audit page displaying a filtered list of tokens that have the GraphQL scope" %>

To export the token list, select **Export .csv**. The CSV file includes the following columns: Owner, Owner Email, Owner ID, Token UUID, Token Description, Last Used At, Last Request IP, Created At, and Scopes.

To see which routes or operations a token calls, and how much of your organization's API usage it accounts for, see [API usage](/docs/apis/api-usage).

### Removing an organization from a token

If you have old API access tokens that should no longer be used, or need to prevent such a token from performing further actions, Buildkite organization administrators can remove the token's access to organization data.

From the [**API Access Audit** page](#auditing-tokens), find the API token whose access you want to remove and select it. You can search for tokens using usernames, token scopes, full IP addresses, admin privileges, or the value of the token itself.

<%= image "token-view.png", width: 1788/2, height: 2288/2, alt: "Screenshot of the API access token page with the Revoke Access button at the bottom of the screen" %>

Scroll to the end of the specific token's page, then select **Remove Organization from Token**.

Removing access from a token sends a notification email to the token's owner, who cannot re-add your organization to the token's scope.

## Restricting API access by IP address

> 📘 Enterprise plan feature
> Restricting API access by IP address is only available to Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan.

If you'd like to limit an API token's access to your organization by IP address, you can create an allowlist of IP addresses in the [organization's API security settings](https://buildkite.com/organizations/~/security/api). You can specify multiple IP addresses, separated by individual spaces, as well as [CIDR notation](https://en.wikipedia.org/wiki/Classless_Inter-Domain_Routing) to specify a range of IP addresses.

You can also manage the allowlist with the [`organizationApiIpAllowlistUpdate`](/docs/apis/graphql/schemas/mutation/organizationapiipallowlistupdate) mutation in the GraphQL API.

## Inactive API tokens revocation

> 📘 Enterprise plan feature
> Revoking inactive API tokens automatically is only available to Buildkite customers on the [Enterprise](https://buildkite.com/pricing) plan.

To enable the inactive API access tokens revocation feature, navigate to your [organization's API security settings](https://buildkite.com/organizations/~/security/api) and specify the maximum timeframe for inactive tokens to remain valid.

An _inactive API access token_ refers to one that has not been used within the specified duration. When an API token surpasses the configured setting, Buildkite will automatically revoke the token's access to your organization.

Upon token revocation, Buildkite will notify the owner of their change in access.

## Programmatically managing tokens

The `access-token` REST API endpoint can be used to retrieve or revoke an API access token. See the [REST API access token](/docs/apis/rest-api/access-token) page for further information.

## API token lifecycle

Buildkite's API access tokens have the following lifecycle characteristics:

- API access tokens are issued for users within a Buildkite organization. The tokens are stored in the Buildkite database (linked to the user ID) and by the user for which they're issued.

- The tokens are associated with a specific user and can only be revoked by that user. Buildkite organization administrators can remove a user from an organization, which prevents the user from accessing any organization resources and pipelines, and prevents access using any API access token associated with that user.

## API token security

This section explains risk mitigation strategies which you can implement, and others which are in place, to prevent your Buildkite API access tokens being compromised.

### Rotation

When you [create an API access token](#creating-and-editing-api-access-tokens-create-an-api-access-token) with the **Token** credential type, you select a **Token Expiry** duration that determines when the token expires. This defaults to seven days if left unset. API access tokens using the **Public Key** credential type do not expire. The best practices regarding regular credential rotation recommended by [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html#key-lifetimes-and-rotation) suggest rotating credentials at least once a year. In case of a security compromise or breach, [invalidate](/docs/apis/managing-api-tokens#auditing-tokens-removing-an-organization-from-a-token) old tokens or [revoke](#inactive-api-tokens-revocation) inactive ones, and issue new tokens.

The [API Access Tokens page](https://buildkite.com/user/api-access-tokens) has a _Duplicate_ button that can be used to create a new token with the same permissions as the existing token.

### GitHub secret scanning program

Learn more about this program in [Token security](/docs/platform/security/tokens).

## FAQs

### Can I view an existing token?

No, you can change the scope and description of a token, or revoke it, but you can't view the actual token after creating it

### Can I re-add my organization to a token?

No. If an organization has revoked a token, it cannot be re-added to the token. The token owner would have to create a new token with access to your organization.

### Can I delete a token?

Yes. If you need to delete a token entirely, you can use the [REST API `access-token` endpoint](/docs/apis/rest-api/access-token#revoke-the-current-token). You will need to know the full token value.

If you own the token, you can revoke your token from the [API access token page](https://buildkite.com/user/api-access-tokens) in your Personal Settings.

### What happens if I remove the access for a token that's currently in use?

The token will lose access to the organization data. Any future API requests will no longer successfully authorize.

### Does restricting API access by IP address apply to the remote MCP server?

Yes. Although the [Buildkite remote MCP server](/docs/apis/mcp-server/remote/configuring-ai-tools) makes API calls from Buildkite's infrastructure, these requests are still subject to your organization's IP allowlist for API token access.

[Agent token]: /docs/agent/self-hosted/tokens
