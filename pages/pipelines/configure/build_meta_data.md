# Using build meta-data

In this guide, we'll walk through using the Buildkite agent's [meta-data command](/docs/agent/cli/reference/meta-data) to store and retrieve data between different steps in a build pipeline.

Meta-data is intended to store data to be used across steps. For example, you can tag a build with the software version it deploys so that you can later identify which build deployed a particular version.

Meta-data is stored at the build level, not the job level. When a job sets a meta-data key, that key-value pair is shared across the entire build. If multiple jobs set the same key, the build retains whichever value was written last.

Meta-data values are each restricted to a maximum of 100 kilobytes (kb). However, meta-data values larger than 1 kb are discouraged. For any such values over 1 kb, use an [artifact](/docs/pipelines/configure/artifacts) instead.

> 🚧
> You should not store secrets or other sensitive information in build meta-data, as it is not a secure medium and its contents can be viewed through the Buildkite interface. Instead, please follow the guidance in [Managing pipeline secrets](/docs/pipelines/security/secrets/managing) for best practices on storing and using secrets in your pipelines.

## Setting data

The agent's `meta-data` command is the only method for setting meta-data. You can run the command from the command line or in a script.

To set meta-data in the meta-data store, use the `set` command with a key/value pair:

```bash
buildkite-agent meta-data set "release-version" "1.1"
```

This command results in the value "1.1" being associated with the key "release-version" in the meta-data store.

Once meta-data is set for a build, it cannot be deleted. It can only be updated using the `set` command.

## Getting data

You can retrieve data from the meta-data store either using the command line or in a script. The same as when setting data, both of these methods use the `buildkite-agent` cli with the `meta-data` command.

Values can only be retrieved from the store after it has been set - ensure that any steps that are getting data are guaranteed to run after the completion of the step that sets the data. One way to ensure workflows in this way is to use a [wait step](/docs/pipelines/configure/step-types/wait-step).

To retrieve meta-data, use the `get` command with the previously set key:

```bash
buildkite-agent meta-data get "release-version"
```

Assuming that the "release-version" key was set with the value from the Setting Data example, this command will return "1.1". If there are no keys matching the name "release-version", it will return an error.

> 📘 Default values
> The `get` command has a `default` flag. You can use this to return a value in the case that the key has not been set.

## Using meta-data on the dashboard

You can add `meta_data[…]=…` query parameters to most builds' URLs to filter down the list of builds shown to only those with certain meta-data.

For example, to list builds in a pipeline which have a "release-version" of "1.1" you can use:

```url
https://buildkite.com/{my-organization}/{my-pipeline}/builds?meta_data[release-version]=1.1
```

You can also append `/meta-data` to the URL of a build to access a page that lists all the meta-data associated with that build:

```url
https://buildkite.com/{my-organization}/{my-pipeline}/builds/{build-number}/meta-data
```

## Using meta-data in the REST API

You can use meta-data to identify builds when searching for builds in the REST API.

For more information, see the [Builds API in the Buildkite REST API documentation](/docs/apis/rest-api/builds).

## Using build input parameters

When a pipeline's steps begin with a `block` or `input` step, any fields will be rendered in the **New Build** dialog.

For example, a pipeline with the slug `activities` in an organization whose slug is `demo` has the following definition:

```yaml
steps:
  - block: What would you like to see?
    fields:
      - text: Which city?
        key: city
      - select: What activities?
        key: activities
        multiple: true
        options:
          - label: Restaurants
            value: restaurants
          - label: Museums
            value: museums
          - label: Sports
            value: sports
```

The **New Build** dialog will include the `block` or `input` step fields, and will set the meta-data fields on the new build.

When a select field that allows multiple options is displayed as checkboxes, the **New Build** dialog currently stores the selected options separated by commas (for example, `restaurants,sports`). Unblocking the same step later in a build stores them separated by newlines. Learn more in the `multiple` attribute of the [block step](/docs/pipelines/configure/step-types/block-step#select-field-attributes) and [input step](/docs/pipelines/configure/step-types/input-step#select-field-attributes) pages.

Meta-data fields can also be pre-populated using query string parameters.

```
https://buildkite.com/organizations/{organization-slug}/pipelines/{pipelines-slug}/builds/new?meta_data[{key}]={value}
```

You can pre-populate the input fields of such pipelines' URLs, which you can bookmark for subsequent use:

```
https://buildkite.com/organizations/demo/pipelines/activities/builds/new?meta_data[city]=Melbourne&meta_data[activities]=restaurants,sports
```

<%= image "new_build_form.png", alt: "New Build form with input fields pre-populated" %>

Using meta-data to pre-populate fields in this way carries some considerations regarding how the input step behaves. Learn more about this in the [Input step](/docs/pipelines/configure/step-types/input-step) page.

A `meta_data` parameter only pre-populates a field when its key matches an input field key defined in the pipeline's steps under **Pipeline Settings** > **Steps**. Keys that are not defined there are ignored by the **New Build** dialog.

The message field of the **New Build** dialog can be pre-populated in the same way, using a `message` query parameter:
```
https://buildkite.com/organizations/demo/pipelines/activities/builds/new?message=Deploy%20v1.2.3
```

To pre-populate the message and meta-data fields together, add both after `#new?` in the short builds URL:
```
https://buildkite.com/{organization-slug}/{pipeline-slug}/builds#new?message=Deploy%20v1.2.3&meta_data[city]=Melbourne
```

On the `builds/new` URL, a `message` parameter combined with one or more `meta_data` parameters is not carried through to the dialog. Use the `#new` fragment form above when you need both.

## Special meta-data

Meta-data keys starting with `buildkite:` are reserved for special values provided by Buildkite. These may be generated on request.

<!-- vale off -->

### buildkite:webhook

<!-- vale on -->

The special `buildkite:webhook` meta-data key can be used to get the body of the webhook which triggered the current build. For example, you can access the [GitHub](/docs/pipelines/source-control/github) push webhook payload in a command step:

```yaml
steps:
  - command: |
      WEBHOOK="$(buildkite-agent meta-data get buildkite:webhook)"
      STARGAZERS="$(jq .repository.stargazers_count <<< "$$WEBHOOK")"
      echo "The current repository has $$STARGAZERS stargazers 💫"
```

The `$$` escapes preserve the shell variable references until the step runs. Without escaping, Buildkite Pipelines substitutes these references before the shell assigns their values. See [Runtime variable interpolation](/docs/pipelines/configure/environment-variables#runtime-variable-interpolation) for details.

This value will only be available for builds triggered by a webhook, and only as long as the full webhook body remains cached — typically for 7 days.

## Further documentation

See the [Buildkite agent build meta-data documentation](/docs/agent/cli/reference/meta-data) for a full list of options and details of Buildkite's meta-data support.
