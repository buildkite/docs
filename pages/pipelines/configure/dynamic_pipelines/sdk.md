# Buildkite SDK

The [Buildkite SDK](https://github.com/buildkite/buildkite-sdk) is an open-source multi-language software development kit (SDK) that makes it easy to script the generation of pipeline steps for dynamic pipelines in native languages. The SDK has simple functions to output and serialize these pipeline steps to YAML or JSON format, which you can then upload to your Buildkite pipeline to execute as part of your pipeline build.

Currently, the Buildkite SDK supports the following languages:

- [JavaScript and TypeScript (Node.js)](#javascript-and-typescript-node-dot-js)
- [Python](#python)
- [Go](#go)
- [Ruby](#ruby)
- [C#](#c-sharp)

Each of the **Installing** sub-sections below assumes that your local environment already has the required language tools installed.

## Share step definitions across pipelines

Use the SDK with ordinary language modules to share individual steps without sharing an entire pipeline. For example, a shared library can define how to build and push a Docker image. Each pipeline then chooses its image name, build context, and other steps. Unlike [pipeline templates](/docs/pipelines/governance/templates), these functions can accept parameters and compose steps at runtime.

The following Python example defines a reusable command step. Use Python 3.10 or later and install the SDK as described in [Python](#python), then save this module alongside your pipeline generator:

```python
from shlex import quote


def docker_image_step(*, key, image, context):
    return {
        "label": f"Build and push {image}",
        "key": key,
        "command": (
            f"docker build --tag {quote(image)} {quote(context)}"
            f" && docker push {quote(image)}"
        ),
    }
```
{: codeblock-file=".buildkite/shared_steps.py"}

Import the function into a pipeline generator and combine the shared step with pipeline-specific steps:

```python
from buildkite_sdk import Pipeline
from shared_steps import docker_image_step

pipeline = Pipeline()
pipeline.add_step(docker_image_step(
    key="api-image",
    image="registry.example.com/api:example-tag",
    context="services/api",
))
pipeline.add_step({"label": "Test API", "command": "./scripts/test-api"})
print(pipeline.to_yaml())
```
{: codeblock-file=".buildkite/api_pipeline.py"}

A second pipeline can import the same function with different parameters:

```python
from buildkite_sdk import Pipeline
from shared_steps import docker_image_step

pipeline = Pipeline()
pipeline.add_step(docker_image_step(
    key="worker-image",
    image="registry.example.com/worker:example-tag",
    context="services/worker",
))
print(pipeline.to_yaml())
```
{: codeblock-file=".buildkite/worker_pipeline.py"}

Upload each generator's output from its respective pipeline. For example, the API pipeline's upload step is:

```yaml
steps:
  - label: "Upload API pipeline"
    command: "python3 .buildkite/api_pipeline.py | buildkite-agent pipeline upload"
```

Replace the example registry, image tags, paths, and test command with values for your project. The agents running the generated image steps need Docker and permission to push to the registry. For Amazon ECR, configure ECR authentication on those agents before the step runs; do not put registry credentials in the generated YAML. The image and test steps run independently. Add [step dependencies](/docs/pipelines/configure/depends-on) if a step needs the image first, and use a unique step key for each call within a build.

For pipelines in the same repository, keep the shared module in that repository. To share definitions across repositories, distribute the module as a versioned internal Python package and install a pinned version in each pipeline's generation environment. The same pattern works with Ruby gems, JavaScript packages, or modules in the other supported SDK languages. Test the generated YAML when updating the shared library so consuming pipelines can adopt changes deliberately.

## JavaScript and TypeScript (Node.js)

Use the Buildkite SDK to generate a pipeline locally, then upload it during a build. This TypeScript example runs directly in [Node.js](https://nodejs.org/en) without `ts-node`.

### Installing

Use Node.js 24 or later with npm on your machine and your Buildkite agent. If you use Node.js 22.x, you need version 22.18 or later to [run TypeScript directly](https://nodejs.org/api/typescript.html).

From your repository root, run `npm init -y` if you don't already have a `package.json` file. Then install the Buildkite SDK:

```bash
npm install @buildkite/buildkite-sdk
```

### Using

Create a `.buildkite` directory if it doesn't already exist. Save the following script as `.buildkite/dynamicPipeline.mts`. The `.mts` extension tells Node.js to use ES modules even if your project uses CommonJS.

```typescript
import { Pipeline } from "@buildkite/buildkite-sdk";

const pipeline = new Pipeline();

pipeline.addStep({
    command: "echo 'Hello, world!'",
});

console.log(pipeline.toYAML());
```
{: codeblock-file=".buildkite/dynamicPipeline.mts"}

Run the script from your repository root:

```bash
node .buildkite/dynamicPipeline.mts
```

The script prints a Buildkite Pipelines [command step](/docs/pipelines/configure/step-types/command-step) as YAML:

```yaml
steps:
  - command: echo 'Hello, world!'
```

For JSON output, replace `pipeline.toYAML()` with `pipeline.toJSON()`.

#### Upload the generated pipeline

Save the following pipeline as `.buildkite/pipeline.yml`. If you already have a pipeline, add the step to its existing `steps` array. The step uses Bash to install dependencies from `package-lock.json` and upload the generated step to the running build:

```yaml
steps:
  - label: "\:pipeline\: Upload dynamic pipeline steps"
    command: |
      set -euo pipefail
      npm ci
      node .buildkite/dynamicPipeline.mts | buildkite-agent pipeline upload
```
{: codeblock-file=".buildkite/pipeline.yml"}

1. Commit both `.buildkite` files, `package.json`, and `package-lock.json`, then push your changes.
1. Configure your pipeline to [load the steps from your repository](/docs/pipelines/configure/defining-steps#step-defaults-pipeline-dot-yml-file).
1. Run a build and open the generated step's job log. You should see `Hello, world!`.

### API documentation

For more detailed API documentation on the Buildkite SDK for TypeScript, consult the [Buildkite SDK's TypeScript API documentation](https://buildkite.com/docs/sdk/typescript/).

## Python

This section explains how to install and use the Buildkite SDK for Python projects.

### Installing

To install the Buildkite SDK for Python (with [uv](https://docs.astral.sh/uv/)) to your local development environment, run this command:

```bash
uv add buildkite-sdk
```

### Using

The following code example demonstrates how to import the Buildkite SDK into a simple Python script, which then generates a Buildkite Pipelines step for a simple [command step](/docs/pipelines/configure/step-types/command-step) that runs `echo 'Hello, world!'`, and then outputs this step to either JSON or YAML format:

```python
from buildkite_sdk import Pipeline

pipeline = Pipeline()
pipeline.add_step({"command": "echo 'Hello, world!'"})

# JSON output
# print(pipeline.to_json())
# YAML output
print(pipeline.to_yaml())
```
{: codeblock-file="dynamic_pipeline.py"}

When you're ready to upload your output JSON or YAML steps to Buildkite Pipelines, you can do so from a currently running pipeline step:

```yaml
# For example, in your pipeline's Settings > Steps:
steps:
  - label: "\:pipeline\: Run dynamic pipeline steps"
    command: python3 .buildkite/dynamic_pipeline.py | buildkite-agent pipeline upload
```

### API documentation

For more detailed API documentation on the Buildkite SDK for Python, consult the [Buildkite SDK's Python API documentation](https://buildkite.com/docs/sdk/python/).

## Go

This section explains how to install and use the Buildkite SDK for [Go](https://go.dev/) projects.

### Installing

To install the Buildkite SDK for [Go](https://go.dev/) to your local development environment, run this command:

```bash
go get github.com/buildkite/buildkite-sdk/sdk/go
```

### Using

The following code example demonstrates how to import the Buildkite SDK into a simple Go script, which then generates a Buildkite Pipelines step for a simple [command step](/docs/pipelines/configure/step-types/command-step) that runs `echo 'Hello, world!'`, and then outputs this step to either JSON or YAML format:

```go
package main

import (
  "fmt"
  "github.com/buildkite/buildkite-sdk/sdk/go/sdk/buildkite"
)

func main() {
    pipeline := buildkite.Pipeline{}

    pipeline.AddStep(buildkite.CommandStep{
        Command: &buildkite.CommandStepCommand{
            String: buildkite.Value("echo 'Hello, world!"),
        },
    })

    // JSON output
    // json, err := pipeline.ToJSON()
    // if err != nil {
    //     log.Fatalf("Failed to serialize JSON: %v", err)
    // }

    // fmt.Println(json)

    // YAML output
    yaml, err := pipeline.ToYAML()
    if err != nil {
        log.Fatalf("Failed to serialize YAML: %v", err)
    }

    fmt.Println(yaml)
}
```
{: codeblock-file="dynamic_pipeline.go"}

When you're ready to upload your output JSON or YAML steps to Buildkite Pipelines, you can do so from a currently running pipeline step:

```yaml
# For example, in your pipeline's Settings > Steps:
steps:
  - label: "\:pipeline\: Run dynamic pipeline steps"
    command: go run .buildkite/dynamic_pipeline.go | buildkite-agent pipeline upload
```

### API documentation

For more detailed API documentation on the Buildkite SDK for Go, consult the [Buildkite SDK's Go API documentation](https://pkg.go.dev/github.com/buildkite/buildkite-sdk/sdk/go).

## Ruby

This section explains how to install and use the Buildkite SDK for [Ruby](https://www.ruby-lang.org/en/) projects.

### Installing

To install the Buildkite SDK for [Ruby](https://www.ruby-lang.org/en/) to your local development environment, run this command:

```bash
gem install buildkite-sdk
```

### Using

The following code example demonstrates how to import the Buildkite SDK into a simple Ruby script, which then generates a Buildkite Pipelines step for a simple [command step](/docs/pipelines/configure/step-types/command-step) that runs `echo 'Hello, world!'`, along with a [label](/docs/pipelines/configure/step-types/command-step#label) attribute, and then outputs this step to either JSON or YAML format:

```ruby
require "buildkite"

pipeline = Buildkite::Pipeline.new

pipeline.add_step(
  label: "some-label",
  command: "echo 'Hello, World!'"
)

# JSON output
# puts pipeline.to_json
# YAML output
puts pipeline.to_yaml
```
{: codeblock-file="dynamic_pipeline.rb"}

When you're ready to upload your output JSON or YAML steps to Buildkite Pipelines, you can do so from a currently running pipeline step:

```yaml
# For example, in your pipeline's Settings > Steps:
steps:
  - label: "\:pipeline\: Run dynamic pipeline steps"
    command: ruby .buildkite/dynamic_pipeline.rb | buildkite-agent pipeline upload
```

### API documentation

For more detailed API documentation on the Buildkite SDK for Ruby, consult the [Buildkite SDK's Ruby API documentation](https://buildkite.com/docs/sdk/ruby/).

## C Sharp

This section explains how to install and use the Buildkite SDK for [C#](https://learn.microsoft.com/en-us/dotnet/csharp/) (.NET) projects.

### Installing

To install the Buildkite SDK for [.NET](https://dotnet.microsoft.com/) to your local development environment, run this command:

```bash
dotnet add package Buildkite.Sdk
```

### Using

The following code example demonstrates how to import the Buildkite SDK into a simple C# script, which then generates a Buildkite pipeline with a build [command step](/docs/pipelines/configure/step-types/command-step), a [wait step](#c-sharp-wait-steps), and a test command step, and then outputs these steps to either JSON or YAML format:

```csharp
using Buildkite.Sdk;
using Buildkite.Sdk.Schema;

var pipeline = new Pipeline();

pipeline.AddStep(new CommandStep
{
    Label = "\:hammer\: Build",
    Command = "dotnet build"
});

pipeline.AddStep(new WaitStep());

pipeline.AddStep(new CommandStep
{
    Label = "\:test_tube\: Test",
    Command = "dotnet test"
});

// JSON output for `buildkite-agent pipeline upload`
// Console.WriteLine(pipeline.ToJson());
// YAML output for `buildkite-agent pipeline upload`
Console.WriteLine(pipeline.ToYaml());
```
{: codeblock-file="DynamicPipeline.cs"}

When you're ready to upload your output JSON or YAML steps to Buildkite Pipelines, you can do so from a currently running pipeline step:

```yaml
# For example, in your pipeline's Settings > Steps:
steps:
  - label: "\:pipeline\: Run dynamic pipeline steps"
    command: dotnet run --project .buildkite/DynamicPipeline.csproj | buildkite-agent pipeline upload
```

Also included in this section are examples of how to use the Buildkite SDK for C# with other step types, including a more complex [command step](#c-sharp-command-steps), a [block step](#c-sharp-block-steps), [wait step](#c-sharp-wait-steps), [trigger step](#c-sharp-trigger-steps), and [group step](#c-sharp-group-steps), as well as [environment variables](#c-sharp-environment-variables).

<h4 id="c-sharp-command-steps">Command steps</h4>

This code example demonstrates a more complex [command step](/docs/pipelines/configure/step-types/command-step) with additional options:

```csharp
pipeline.AddStep(new CommandStep
{
    Label = "\:dotnet\: Build",
    Key = "build",
    Command = "dotnet build --configuration Release",
    Agents = new AgentsObject { ["queue"] = "linux" },
    TimeoutInMinutes = 30
});
```

<h4 id="c-sharp-block-steps">Block steps</h4>

This code example demonstrates how to implement a [block step](/docs/pipelines/configure/step-types/block-step):

```csharp
pipeline.AddStep(new BlockStep
{
    Block = "\:rocket\: Deploy to Production?",
    Prompt = "Are you sure?"
});
```

<h4 id="c-sharp-wait-steps">Wait steps</h4>

This code example demonstrates how to implement a [wait step](/docs/pipelines/configure/step-types/wait-step):

```csharp
pipeline.AddStep(new WaitStep());
pipeline.AddStep(new WaitStep { ContinueOnFailure = true });
```

<h4 id="c-sharp-trigger-steps">Trigger steps</h4>

This code example demonstrates how to implement a [trigger step](/docs/pipelines/configure/step-types/trigger-step):

```csharp
pipeline.AddStep(new TriggerStep
{
    Trigger = "deploy-pipeline",
    Build = new TriggerBuild { Branch = "main" }
});
```

<h4 id="c-sharp-group-steps">Group steps</h4>

This code example demonstrates how to implement a [group step](/docs/pipelines/configure/step-types/group-step):

```csharp
pipeline.AddStep(new GroupStep
{
    Group = "\:test_tube\: Tests",
    Steps = new List<IGroupStep>
    {
        new CommandStep { Label = "Unit", Command = "dotnet test" },
        new CommandStep { Label = "Integration", Command = "dotnet test --filter Integration" }
    }
});
```

<h4 id="c-sharp-environment-variables">Environment variables</h4>

This code example demonstrates how to access [environment variables](/docs/pipelines/configure/environment-variables):

```csharp
using Buildkite.Sdk;

var branch = EnvironmentVariable.Branch;
var commit = EnvironmentVariable.Commit;
var buildNumber = EnvironmentVariable.BuildNumber;
```

<!--

### API documentation

For more detailed API documentation on the Buildkite SDK for C#, consult the [Buildkite SDK's C# API documentation](https://buildkite.com/docs).

-->

## Developing the Buildkite SDK

Since the Buildkite SDK is open source, you can make your own contributions to this SDK. Learn more about how to do this from the [Buildkite SDK's README](https://github.com/buildkite/buildkite-sdk?tab=readme-ov-file#buildkite-sdk).
