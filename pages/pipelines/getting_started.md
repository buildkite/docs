---
keywords: docs, pipelines, tutorials, getting started, test engine, test suite
---

# Getting started with Pipelines

Welcome to Buildkite Pipelines, a secure, scalable, and flexible platform for building CI/CD workflows. This tutorial walks you through the fundamentals in four stages:

1. [Create a new pipeline](#create-a-new-pipeline) from one of the Buildkite-provided examples, to learn the **New Pipeline** page and see how a build runs.
1. [Create your own pipeline](#create-your-own-pipeline) by adding a pipeline definition to your own repository.
1. [Add a test suite](#add-a-test-suite) using [Test Engine](/docs/pipelines/configure/tests) — the testing layer of Buildkite Pipelines — to collect results from your test runners.
1. [Review your agents](#review-your-agents) to see where your jobs run.

## Before you start

> 📘
> This tutorial assumes that you're new to Buildkite Pipelines. To begin, [create a free, personal Buildkite account](<%= buildkite_url.signup_path %>).

From the **Start building for free** page, do either of the following:

- Select **Sign up with GitHub** and then **Authorize Buildkite** to access your GitHub account. If prompted with the **Install Buildkite** page in GitHub, select **All repositories** (recommended), or **Only select repositories** to limit the installation scope.

- Select **Continue with Email**, enter your **Full name**, **Email** address, and **Password**, then select **Sign up**.
    1. Follow the instructions on the **Verify your email** page and select the verification link in the email sent to that address.
    1. On the **Create organization** page, enter a name for your Buildkite organization.

Either path takes you to the **New Pipeline** page, where you can begin [creating your new pipeline](#create-a-new-pipeline).

## Create a new pipeline

A [_pipeline_](/docs/pipelines/glossary#pipeline) is what represents a CI/CD workflow in Buildkite Pipelines. You define each pipeline with a series of [_steps_](/docs/pipelines/glossary#step) to run. When you trigger a pipeline, you create a [_build_](/docs/pipelines/glossary#build), and steps are dispatched as [_jobs_](/docs/pipelines/glossary#job), which are run on [agents](/docs/pipelines/glossary#agent). Jobs are independent of each other and can run on different agents.

If you signed up:

- With GitHub, the **New Pipeline** page's **Git scope** is set to your GitHub account, with its most recently updated repository selected in the **Repository** field. To explore example pipelines instead, select **try an example** in the page header. If your GitHub account has no repositories, the **Starter pipeline** of the **Buildkite Examples** is selected automatically.
- By email, the **New Pipeline** page presents the **Starter pipeline** of the **Buildkite Examples**.

### Understanding the New Pipeline page

<%= image "new-pipeline-page.png", width: 2136/2, height: 1132/2, alt: "New Pipeline page with the 'try an example' link in the header" %>

The **New Pipeline** page has the following fields:

- **Git scope**: Select from these options:

    * Your GitHub account or organization.
    * **Buildkite Examples**, which build projects across a variety of use cases.
    * **Use remote URL** for **GitLab**, **Bitbucket**, or **Any account**, for any other remotely accessible Git repository. The **Manage accounts** option configures connections to these repository providers. See [Source control](/docs/pipelines/source-control) for more information.
    * **Connect GitHub account**, useful if you signed up by email and need to connect your GitHub account—this generates the [same **Install Buildkite** step as in the GitHub sign-up process](#before-you-start).

- **Repository**: Select the Git repository available to your selected **Git scope**. Upon selection:

    * In regular setup, the **Checkout using** option appears, where you can select **SSH** or **HTTPS**.
    * In regular setup for non-**Buildkite Examples** repositories, the [**Build Triggers** section](/docs/pipelines/configure/auto-create-build-triggers) may appear, showing the actions that trigger a build. Clear the **Trigger builds when** checkbox to disable triggering.

- **Pipeline name**: Auto-generated from your repository's name; change it here if needed.
- **Description** ( _optional_ ): A description shown under the pipeline name on the main **Pipelines** page.
- **Default Branch**: The branch your pipeline builds by default. Leave unchanged for this tutorial.
- **Teams**: The Buildkite teams with permission to build your pipeline.

    **Note:** If you just [signed up to Pipelines](#before-you-start), this field won't appear until [teams](/docs/platform/team-management) are configured. If shown, leave it unchanged for this tutorial.

- **Cluster**: The Buildkite cluster whose agents build your pipeline. Leave unchanged for this tutorial.
- **YAML Steps editor**: Define steps for your main Buildkite pipeline. To start, pick an initial pipeline from the **Template** dropdown:

    * **Helper templates**:
        - **Hello world**: A simple example of command syntax in Buildkite pipeline YAML.
        - **Pipeline upload**: Uploads a Buildkite pipeline stored in your repository.
    * **Example templates**: Pipelines used to build example projects available from the **Repository** field when **Git scope** is set to **Buildkite Examples**.

    If Buildkite Pipelines discovers GitHub Actions workflows in a repository connected through the full-access **GitHub** repository provider, it selects **Run GitHub Actions workflows on Buildkite** instead of the editor, including when Buildkite configuration also exists. Pipeline settings remain available alongside it. Select **Create GitHub Actions pipeline** to create a dedicated GitHub Actions pipeline trigger and signed webhook, skipping traditional webhook setup. Select **Configure Buildkite pipeline** to return to the editor, or **Use workflows** to switch back without losing entered YAML. See [GitHub Actions Compatibility](/docs/pipelines/migration/run-github-actions-workflows#add-a-github-actions-workflow-to-a-pipeline-create-a-github-actions-pipeline) for setup and availability during the public preview.

> 📘
> If you've already created a pipeline definition at `.buildkite/pipeline.yml` in your selected **Repository**, select the **Pipeline upload** option from the **Template** dropdown of the **YAML Steps editor**. This generates a step that uploads and runs the rest of your pipeline from that file. For repositories connected through GitHub with code access or Origin, Buildkite Pipelines automatically detects existing pipeline configuration files and pre-selects **Pipeline upload** for regular setup. If GitHub Actions setup is selected, choose **Configure Buildkite pipeline** to use that configuration. Learn more in [Create your own pipeline](#create-your-own-pipeline).

### Example pipelines

To build a sample pipeline:

1. Ensure **Buildkite Examples** is selected in **Git scope** and select **Starter pipeline**.
1. In the **YAML Steps editor**, note the three steps (`build`, `test`, `deploy`), their job dependency order, and the annotation-related command in the `deploy` step.
1. Select **Create and run** to create your **Starter pipeline** and run its first build.
1. Once the build completes, check its **Annotations** tab, which displays the content of the repository's `.buildkite/annotation.md` file.

Try creating and building other **Buildkite Examples** that suit the technologies you work with. More example repositories are available from the [Buildkite Resources Examples](https://buildkite.com/resources/examples/) page.

> 📘
> For each **Buildkite Examples** repository, the pipeline shown in the **YAML Steps editor** is retrieved from that repository's `.buildkite/pipeline.yml` file. A Buildkite pipeline commits nothing to your repository unless you explicitly instruct it to.

## Create your own pipeline

This section walks you through writing a pipeline definition for your own code — stored as a `.buildkite/pipeline.yml` file in your repository — and creating a Buildkite pipeline that uploads and runs it. You'll need a repository (real or experimental) and a task to perform with it, such as running tests or a script.

### Define the steps

Steps can do anything from building and testing your code to deploying it. Start simple and iterate, running the pipeline to verify it works as you go.

To define the steps:

1. Decide the goal of the pipeline.
1. Look for an [example pipeline](https://buildkite.com/resources/examples/) closest to that goal, or a [pipeline template](https://buildkite.com/platform/pipelines/templates/) for your technology stack, as a starting point.

    **Note:** If you have a pipeline defined in another CI/CD platform (GitHub Actions, Jenkins, CircleCI, or Bitbucket Pipelines), use the [Pipeline converter](/docs/pipelines/converter) to convert its syntax.

1. In the root of your repository, create a file named `pipeline.yml` in a `.buildkite` directory.
1. In `pipeline.yml`, define your pipeline steps. You can use the following example pipeline to verify that your repository checkout, pipeline upload, and step dependencies work. The commands print messages without building, testing, or deploying your code:

    ```yaml
    steps:
      - label: "\:hammer\: Build"
        command: "echo 'Build placeholder'"
        key: build

      - label: "\:test_tube\: Test"
        command: "echo 'Test placeholder'"
        key: test
        depends_on: build

      - label: "\:rocket\: Deploy"
        command: "echo 'Deploy placeholder'"
        key: deploy
        depends_on: test
    ```

    See [Defining steps](/docs/pipelines/configure/defining-steps) for customization options.

1. Commit and push this file to your repository.

### Create a pipeline

Next, create a new pipeline that uploads the pipeline definition from your repository:

1. Select **Pipelines** to navigate to the [Buildkite dashboard](https://buildkite.com/).
1. Select **New pipeline**.

    **Note:** Use **Git scope** > **Use remote URL** to connect a Bitbucket, GitLab, or other GitHub account. After connecting, select its repositories from the **Repository** dropdown.

1. If you connected an account in **Git scope**, select the **Repository** to use.
1. Enter your pipeline's **Pipeline name** and **Description** (changeable later from settings).
1. In the **YAML Steps editor**, ensure there's a step to upload the definition from your repository. Generate this automatically using the **Pipeline upload** option from the **Template** dropdown:

    ```yaml
    steps:
      - label: "\:pipeline\:"
        command: buildkite-agent pipeline upload
    ```

1. Select **Create pipeline**.
1. On the next page, select **New Build**. In the dialog, enter a short **Message** (for example, **My first build**) and select **Create Build**. The build page opens and the build begins.

If you used the example pipeline definition provided above, once the build passes, replace each `echo` command in `.buildkite/pipeline.yml` with the corresponding command for your project.

If you've configured webhooks, your pipeline triggers when you push updates to the repository. Otherwise, select **New Build** in the Buildkite dashboard to trigger it. To add more functionality, edit your steps and repeat.

For other ways to start a build and help with builds that don't start, see [Starting a new build](/docs/pipelines/starting-a-new-build). If you still have trouble, contact support at support@buildkite.com.

> 📘 Pipeline slugs and names
> A pipeline's _slug_ (part of its URL) is [derived from the pipeline's **Name**](#create-your-own-pipeline-deriving-a-pipeline-slug-from-the-pipelines-name). Changing the **Name** also changes the slug, but previous slugs automatically redirect to the current one.

### Using private repositories

When you create a new pipeline with a private repository URL, you'll see instructions for configuring your source control's webhooks. Once you've followed those instructions, configure repository access for your agents. For GitHub repositories on self-hosted agents, enable [GitHub App token checkout](/docs/agent/self-hosted/code-access#using-a-buildkite-issued-github-app-token) on the queue to use temporary, read-only credentials without installing SSH keys. For other options, see [self-hosted agent code access](/docs/agent/self-hosted/code-access) or [Buildkite hosted agent code access](/docs/agent/buildkite-hosted/code-access).

### Deriving a pipeline slug from the pipeline's name

<%= render_markdown partial: 'platform/deriving_a_pipeline_slug_from_the_pipelines_name' %>

Creating a new pipeline with a name that matches an existing pipeline's name results in an error.

## Add a test suite

Once your pipeline runs its test runners, layer [Test Engine](/docs/pipelines/configure/tests) on top to collect, analyze, and manage results. The three steps are:

1. Create a [test suite](/docs/pipelines/configure/tests/test-suites)
1. Configure a [test collector](/docs/pipelines/configure/tests/test-collection) in your project
1. Wire the suite's API token into your pipeline

> 📘 Recommended setup
> The recommended way to set up a new test suite is to add the [Tests Buildkite plugin](https://buildkite.com/resources/plugins/buildkite-plugins/tests-buildkite-plugin/) to the step that runs your tests.
> The plugin is configuration-only — you can get a test suite reporting to Buildkite Test Engine through changes to `pipeline.yml` alone, with no modifications to your application code. Use a [language-specific test collector](/docs/pipelines/configure/tests/test-collection) when you want deeper framework integration.

### Create a test suite

To create a new test suite:

1. Select **Test Suites** in the global navigation.
1. Select **New test suite**.
1. On the **Identify, track and fix problematic tests** page, enter an optional **Application name**, for example, `My project`.
1. Enter a mandatory **Test suite name**, for example, `My project test suite`.
1. Enter the **Default branch name** that Test Engine shows trends for (changeable any time), usually `main`.
1. Enter an optional **Suite emoji** using [emoji syntax](/docs/pipelines/emojis), for example, `\:test_tube\:`.
1. Enter an optional **Suite color** using `#RRGGBB` syntax. See [HTML Color Codes](https://htmlcolorcodes.com/) for help choosing.

    **Note:** Select one of the testing framework buttons towards the end of the page to open detailed [test collection](/docs/pipelines/configure/tests/test-collection) instructions for your test runners (used in the next section). If your framework isn't listed, see [Collecting test data from other test runners](/docs/pipelines/configure/tests/test-collection/other-collectors). Keep the relevant documentation page open.

1. Select **Set up suite**.
1. If your Buildkite organization has the [teams feature](/docs/platform/team-management/permissions) enabled, select the **Teams** to grant access to this test suite, then **Continue**.

    The **Complete test suite setup** page appears, prompting you to [configure your test collector](#add-a-test-suite-configure-your-project-with-its-test-collector).

### Configure your project with its test collector

1. On the **Complete test suite setup** page, under **Set up an integrated test collector**, select the option matching your test runners.
1. Follow the instructions on the right of the page (and the documentation page opened above) to implement test collection for your project.

    **Note:** When instructed to add `BUILDKITE_ANALYTICS_TOKEN` to your CI environment, use the **Test Suite API Token** shown at the top of this page. You'll use it again in [Automate the test runner with Buildkite Pipelines](#add-a-test-suite-automate-the-test-runner-with-buildkite-pipelines).

1. Add and commit your test collector changes to your project to a new branch. For example:

    ```bash
    git add .
    git commit -m "Install and set up test collector for Buildkite Test Engine"
    git push
    ```

1. Open a terminal in your project's root directory and run your project's test command with the `BUILDKITE_ANALYTICS_TOKEN` environment variable set. The test runner executes your tests. The collector you configured sends the results to Buildkite Test Engine, so you don't need to run the collector separately.

    For example, use one of the following commands in Bash, depending on your test framework. Replace `YOUR_TEST_SUITE_API_TOKEN` with the **Test Suite API Token** from the **Complete test suite setup** page. These examples assume you've installed and configured the matching collector in the previous steps.

    For RSpec:

    ```bash
    BUILDKITE_ANALYTICS_TOKEN='YOUR_TEST_SUITE_API_TOKEN' bundle exec rspec
    ```

    For Jest:

    ```bash
    BUILDKITE_ANALYTICS_TOKEN='YOUR_TEST_SUITE_API_TOKEN' npx jest
    ```

    For pytest:

    ```bash
    BUILDKITE_ANALYTICS_TOKEN='YOUR_TEST_SUITE_API_TOKEN' pytest
    ```

    If your project uses a different test command, use that command after the environment variable assignment instead.

1. After the test command completes, open your test suite in Buildkite Test Engine and check that the collected results appear.

### Automate the test runner with Buildkite Pipelines

To populate the suite on every build, wire the **Test Suite API Token** into the pipeline you created in [Create your own pipeline](#create-your-own-pipeline):

1. Copy your **Test Suite API Token** (later retrievable from **Settings** > **Suite token**) and configure it as a [Buildkite secret](/docs/pipelines/security/secrets/buildkite-secrets) with a name like `MY_PROJECT_TEST_SUITE_TOKEN`.

1. In your repository's `.buildkite/pipeline.yml`, expose that secret to the step that runs your test command as `BUILDKITE_ANALYTICS_TOKEN`:

    ```yaml
    steps:
      - label: "Run tests"
        command:
          - test-runner-execution-command
          # Assumes your agent is running the required resources for this.
        secrets:
          BUILDKITE_ANALYTICS_TOKEN: MY_PROJECT_TEST_SUITE_TOKEN
    ```

1. Commit and push the change, then trigger a new build. Once the build completes, the test results appear in your test suite.

Learn more in [Create a secret](/docs/pipelines/security/secrets/buildkite-secrets#create-a-secret) and [Use a Buildkite secret in a job](/docs/pipelines/security/secrets/buildkite-secrets#use-a-buildkite-secret-in-a-job).

## Review your agents

Select **Agents** in the global navigation to review your clusters and queues.

Agents run your pipeline jobs, one job at a time. [Queues](/docs/agent/queues) route jobs to groups of agents. [Clusters](/docs/pipelines/security/clusters) group pipelines and queues. A pipeline's jobs run only on agents in its cluster.

When you start a Buildkite Pipelines trial, the **Default cluster** includes the following hosted queues:

- **Linux AMD64**: **linux-small** (the default), **linux-medium**, and **linux-large**
- **Linux ARM64**: **linux-arm64-small**, **linux-arm64-medium**, and **linux-arm64-large**
- **macOS**: **macos-medium**, **macos-large**, **macos-15-medium** (Sequoia), **macos-26-medium** (Tahoe 26.6), and **macos-27-medium** (Golden Gate)
- **Windows**: **windows-small**, **windows-medium**, and **windows-large**

GitHub Actions-style `macos-<version>` runner labels map to the queues that pin a specific macOS version.

These queues use [Buildkite hosted agents](/docs/agent/buildkite-hosted). Buildkite Pipelines provisions a new agent for each job and removes it when the job finishes. You don't need to manage build infrastructure.

You can also use [self-hosted agents](/docs/agent/self-hosted) that you manage in your own infrastructure. See [Buildkite Pipelines architecture](/docs/pipelines/architecture) for the differences.

The cluster also has a cache registry named **Default**, which [Buildkite Cache](/docs/pipelines/configure/cache) uses to track the files your jobs save and restore.

## Next steps

You've created a pipeline from a Buildkite Example, written and uploaded your own pipeline definition, and added a Test Engine test suite that collects results from every build.

From here:

- Invite your team from your [organization's user settings](https://buildkite.com/organizations/-/users/new). Email invitations expire after 7 days and must be re-sent if unaccepted.

    **Note:** To invite others, your email address must first be verified. Go to your [personal email settings](https://buildkite.com/user/emails) and select **Resend Verification**.

- Learn to [create more complex pipelines](/docs/pipelines/configure/defining-steps) with dynamic definitions, conditionals, and concurrency.
- Speed up your builds with [Buildkite Cache](/docs/pipelines/configure/cache), which reuses dependencies between builds instead of downloading or rebuilding them every time.
- Browse the [pipeline templates](https://buildkite.com/platform/pipelines/templates/) for examples across different technology stacks and use cases.
- Explore the [featured public pipelines](https://buildkite.com/platform/pipelines/public/) to see how projects such as Bazel, Elastic, and Rails use Buildkite Pipelines.
- Browse the [Test Engine overview](/docs/pipelines/configure/tests) for the full set of test-suite features, including [workflows](/docs/pipelines/configure/tests/workflows) for flaky test detection and [test splitting](/docs/pipelines/configure/tests/test-splitting) with bktest.
- Review the [CI environment variables](/docs/pipelines/configure/tests/test-collection/ci-environments) that collectors auto-detect.
- If you've configured self-hosted queues with agents, customize your [agent configuration](/docs/agent/self-hosted/configure).
- Learn to use [lifecycle hooks](/docs/agent/hooks).
- Tailor Buildkite to fit your workflows with [plugins](/docs/pipelines/integrations/plugins) and the [API](/docs/apis).
- Give AI coding agents the context they need in [Getting started with coding agents](/docs/pipelines/getting-started-with-coding-agents).
