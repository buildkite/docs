# GitHub Actions

For a comparison of Buildkite Pipelines and GitHub Actions, see [Buildkite vs. GitHub Actions](https://buildkite.com/resources/comparison/buildkite-vs-github-actions).

## Migrating from GitHub Actions to Buildkite

Buildkite Pipelines now supports many of the same GitHub webhook events that GitHub Actions uses as workflow triggers, making incremental migration easier.

To run supported GitHub Actions workflows as jobs in Buildkite during an incremental migration, use [GitHub Actions Compatibility](/docs/pipelines/migration/run-github-actions-workflows).

### Webhook event triggers

The following GitHub webhook events can trigger Buildkite Pipelines builds:

- Pull request reviews (`pull_request_review`)
- Pull request review comments (`pull_request_review_comment`): inline diff comments
- Check runs (`check_run`)
- Releases (`release`)
- Issue comments (`issue_comment`)
- Issue activity (`issues`, private preview)
- Deployment statuses (`deployment_status`)
- Branch/tag creation (`create`)

### Expanded pull request actions

In addition to builds created when a pull request is opened or updated, Buildkite Pipelines supports these actions: `edited`, `reopened`, `labeled`, `unlabeled`, `ready_for_review`, `converted_to_draft`, `review_requested`, and `dequeued`.

### Conditional variables

Use the following variables to write fine-grained build filters similar to the GitHub Actions `on.<event>.types` filtering:

- `build.source_event`: the GitHub webhook event that triggered the build.
- `build.source_action`: the specific action within that event.
- `build.pull_request.label`: the specific label that was just added or removed, so you can filter on exactly which label changed.

For full configuration details, see the [GitHub integration docs](/docs/pipelines/source-control/github#running-builds-on-additional-github-events).

## Triggering pipelines using GitHub Actions

[GitHub Actions](https://github.com/features/actions) is a GitHub-based workflow automation platform. You can use the GitHub actions [Trigger Buildkite Pipeline](https://github.com/marketplace/actions/trigger-buildkite-pipeline) to trigger a build on a Buildkite pipeline.

The Trigger Buildkite Pipeline GitHub Action allows you to:

- Create builds in Buildkite pipelines and set `commit`, `branch`, `message`.
- Save the build JSON response to `${HOME}/${GITHUB_ACTION}.json` for downstream actions.

Find the Trigger Buildkite Pipeline on [GitHub Marketplace](https://github.com/marketplace) or follow [this link](https://github.com/marketplace/actions/trigger-buildkite-pipeline) directly.

<%= image "trigger-buildkite-pipeline.png", width: 2630/2, height: 1692/2, alt: "Trigger Buildkite Pipeline GitHub Action on GitHub" %>

## Before you start

This tutorial assumes some familiarity with GitHub and using GitHub Actions. Learn more about GitHub Actions from their [documentation](https://docs.github.com/en/actions/learn-github-actions).

## Creating the workflow for Buildkite GitHub Actions

1. If a workflow directory does not exist yet, create the `.github/workflows` directory in your repo to store the workflow files for Buildkite Pipeline Action.
1. Create a [Buildkite API access token](/docs/apis/rest-api#authentication) with `write_builds` [scope](/docs/apis/managing-api-tokens#token-scopes), and save it to your GitHub repository's Settings in Secrets. Learn more about this in [Creating secrets for a repository](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-a-repository) in GitHub's documentation.
1. Define your GitHub Actions workflow with the details of the pipeline to be triggered. To ensure that the latest version is always used, click "Use latest version" on the [Trigger Buildkite Pipeline](https://github.com/marketplace/actions/trigger-buildkite-pipeline) page. Copy and paste the code snippet provided.
1. Configure the workflow by setting the applicable configuration options.

## Example workflow

The following workflow creates a build in Buildkite Pipelines for the commit at the tip of each branch push. Replace `my-org/my-deploy-pipeline` with your organization and pipeline slugs. If your repository secret has a different name, replace `TRIGGER_BK_BUILD_TOKEN` with that name.

```yaml
"on":
  push:
    branches:
      - '**'

jobs:
  trigger-buildkite:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger a Buildkite build
        uses: buildkite/trigger-pipeline-action@v2.0.0
        with:
          buildkite_api_access_token: ${{ secrets.TRIGGER_BK_BUILD_TOKEN }}
          pipeline: "my-org/my-deploy-pipeline"
          branch: ${{ github.ref_name }}
          commit: ${{ github.sha }}
          message: "Triggered from GitHub Actions"
```
{: codeblock-file="trigger-pipeline-action.yml"}

## Configuring the workflow

Refer to the [action.yml](https://github.com/buildkite/trigger-pipeline-action/blob/master/action.yml) for the input parameters required.

See [Trigger-pipeline-action](https://github.com/buildkite/trigger-pipeline-action) for more details, code, or to contribute to or raise an issue for the Buildkite GitHub Action.
