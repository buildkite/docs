# Saved views

Saved views let you create, name, and easily access custom test views within Buildkite Test Engine. This is useful for teams who frequently search using the same set of tags or labels.

You can create saved views from three locations:

- The test suite's **Summary** page in Test Engine
- The test suite's **Tests** page in Test Engine
- The [**Tests** tab on a build page](/docs/pipelines/configure/tests/test-suites#tests-tab-on-build-pages) in Buildkite Pipelines

Views you save on a test suite page are shared with everyone who can access the suite. On a build page, you can save a default view for one pipeline or your whole Buildkite organization.

## Creating views from the Summary or Tests page

1. On the test suite's **Summary** or **Tests** page, select **Filter**, then select as many filter values as you would like.
1. Select **Display**, then select the columns you would like to appear in your view.
1. Select **Save view** in the filter bar.
1. Select one of the following options:
    * **Save as default view:** Available on the **Summary** page only. Sets the view as the default for the test suite.
    * **Create a new view:** Available on both the **Summary** and **Tests** pages. Give your view a name, then select **Save view**.

    <%= image "saved-views-test-index.png", width: 3144/2, height: 988/2, alt: "Screenshot of test index saved view" %>

## Creating views from the build Tests tab

The **Tests** tab uses the pipeline default if one exists. Otherwise, it uses the organization default. For example, you can show only failed tests for one pipeline without changing what other pipelines show.

If your plan includes saved views, the permissions you need to save or remove a default depend on where it applies:

- For one pipeline, you need [**Full Access**](/docs/pipelines/security/permissions#manage-teams-and-permissions-pipeline-level-permissions) to that pipeline.
- For the organization, you must be a [Buildkite organization administrator](/docs/pipelines/security/permissions#manage-teams-and-permissions-organization-level-permissions).

To save a default view:

1. Open a build and select **Tests**.
1. Change the filters or the columns shown in the test results.
1. Depending on the controls on your build page, use one of these menus:
    * **Save view**: Select **Save as default view for pipeline** or **Save as default view for organization**, then select **Save default filters**.
    * **Display options**: On the **Results** tab, select **Display options** > **Save as default…**, then select **For this pipeline** or **For all pipelines**.

### Remove a shared default

Use **Manage…** to remove a shared default. To discard only your unsaved changes, select **Reset…** > **Discard changes** instead.

1. On the build page, select **Tests** > **Results**.
1. Select **Display options** > **Manage…**. This menu appears only when a shared default exists in this view.
1. Select **Remove** next to **Pipeline default** or **Organization default**.
1. Review which view will apply, then select **Remove default**.

Removing a pipeline default restores the organization default, if one exists. Removing the organization default leaves pipeline defaults unchanged. Pipelines without either default use the standard **Tests** view.

## Deleting views

To delete a saved view from a test suite:

1. Navigate to the test suite's **Settings** > **Saved Views**.
1. On the view to be deleted, select its **Delete** button.
