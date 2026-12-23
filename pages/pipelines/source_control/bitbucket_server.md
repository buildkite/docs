# Bitbucket Data Center

To trigger builds from Bitbucket Data Center, select **Bitbucket Server** as the repository provider in Buildkite Pipelines. If Atlassian hosts your repositories, follow the [Bitbucket Cloud guide](/docs/pipelines/source-control/bitbucket) instead.

Atlassian [ended support for Bitbucket Server](https://www.atlassian.com/licensing/server-end-of-support) on February 15, 2024. Buildkite Pipelines still uses the **Bitbucket Server** label for the Data Center integration.

## Connect Bitbucket Data Center

The Bitbucket Data Center integration is available on the [Pro and Enterprise plans](https://buildkite.com/pricing).

1. In your Buildkite organization, select **Settings** > **Repository Providers** > **Bitbucket Server**.
1. In **URLs**, enter the full URL of your Bitbucket Data Center instance, for example, `https://bitbucket.example.com`. Include the port if needed.
1. Optional: To restrict which IP addresses can trigger builds, select **Network Settings** > **Allowed IP Addresses** and enter the allowed addresses.
1. Select **Save Settings**.
1. [Create a pipeline](/docs/pipelines/getting-started#create-your-own-pipeline-create-a-pipeline) using your Bitbucket Data Center repository URL.

## Set up the webhook

The webhook lets Bitbucket Data Center trigger builds in Buildkite Pipelines when you push code or open a pull request.

1. Select **Pipelines** > your pipeline > **Settings**. If Buildkite Pipelines recognizes the repository URL, **Bitbucket Server** appears in the sidebar.
1. Select **Bitbucket Server** and open the webhook setup instructions.
1. Follow the instructions for **Bitbucket Server 7.0 or later** to create the webhook in Bitbucket Data Center. You need repository administrator permissions in Bitbucket Data Center.

> 📘 Accessing private repositories
> To let agents clone private repositories, configure code access separately. Store an SSH key as a [Buildkite secret](/docs/pipelines/security/secrets/buildkite-secrets) and reference it with [`checkout.ssh_secret`](/docs/pipelines/configure/git-checkout#ssh-key-from-buildkite-secrets) in your pipeline YAML. For full setup instructions, see [self-hosted agent code access](/docs/agent/self-hosted/code-access) or [Buildkite hosted agent code access](/docs/agent/buildkite-hosted/code-access).

## Branch configuration and settings

<%= render_markdown partial: 'pipelines/source_control/branch_config_settings' %>

## Using one repository in multiple pipelines and organizations

<%= render_markdown partial: 'pipelines/source_control/one_repo_multi_org' %>

## Build skipping

<%= render_markdown partial: 'pipelines/source_control/build_skipping' %>
