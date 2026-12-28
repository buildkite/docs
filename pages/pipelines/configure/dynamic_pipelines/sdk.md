# Buildkite SDK

The [Buildkite SDK](https://github.com/buildkite/buildkite-sdk) is an open-source multi-language software development kit (SDK) that makes it easy to script the generation of pipeline steps for dynamic pipelines in native languages. The SDK has simple functions to output and serialize these pipeline steps to YAML or JSON format, which you can then upload to your Buildkite pipeline to execute as part of your pipeline build.

Currently, the Buildkite SDK supports the following languages:

- [JavaScript and TypeScript (Node.js)](#javascript-and-typescript-node-dot-js)
- [Python](#python)
- [Go](#go)
- [Ruby](#ruby)
- [C#](#c-sharp)

Run the commands for your language from the repository root. Create a `.buildkite` directory if it doesn't already exist. The upload examples use Bash on the Buildkite agent. If you already have a `.buildkite/pipeline.yml` file, add the upload step to its existing `steps` array.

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

Commit the shared module and both generators with `pyproject.toml` and `uv.lock`. Use `uv run --locked` to run each generator with the dependencies from the lockfile. For example, the API pipeline's upload step is:

```yaml
steps:
  - label: "Upload API pipeline"
    command: |
      set -euo pipefail
      uv run --locked python .buildkite/api_pipeline.py | buildkite-agent pipeline upload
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

Use Python 3.10 or later and [uv](https://docs.astral.sh/uv/) on your machine and your Buildkite agent. Use `uv run` to run the generator in the project's virtual environment.

### Installing

If your repository doesn't have a `pyproject.toml` file, run `uv init --bare` first. Then add the SDK to your project:

```bash
uv add buildkite-sdk
```

### Using

Save this generator as `.buildkite/dynamic_pipeline.py`:

```python
from buildkite_sdk import Pipeline

pipeline = Pipeline()
pipeline.add_step({"command": "echo 'Hello, world!'"})
print(pipeline.to_yaml())
```
{: codeblock-file=".buildkite/dynamic_pipeline.py"}

Preview the pipeline locally:

```bash
uv run --locked python .buildkite/dynamic_pipeline.py
```

The generator prints this YAML:

```yaml
steps:
- command: echo 'Hello, world!'
```

For JSON output, replace `pipeline.to_yaml()` with `pipeline.to_json()`.

#### Upload the generated pipeline

Add this step to `.buildkite/pipeline.yml`. The `uv run --locked` command installs the dependencies from `uv.lock` and fails if the lockfile needs an update.

```yaml
steps:
  - label: "\:pipeline\: Upload dynamic pipeline steps"
    command: |
      set -euo pipefail
      uv run --locked python .buildkite/dynamic_pipeline.py | buildkite-agent pipeline upload
```
{: codeblock-file=".buildkite/pipeline.yml"}

Commit both `.buildkite` files, `pyproject.toml`, and `uv.lock`, then push your changes. [Run a build and check the generated step](#verify-the-upload).

### API documentation

For more detailed API documentation on the Buildkite SDK for Python, consult the [Buildkite SDK's Python API documentation](https://buildkite.com/docs/sdk/python/).

## Go

Use [Go](https://go.dev/) 1.25.4 or later on your machine and your Buildkite agent.

### Installing

If your repository doesn't have a `go.mod` file, run `go mod init example.com/my-project` with your module path. Then install the package that the generator imports:

```bash
go get github.com/buildkite/buildkite-sdk/sdk/go/sdk/buildkite
```

### Using

Create the `cmd/pipeline` directory and save this generator as `cmd/pipeline/main.go`. Go skips directories that start with a period, such as `.buildkite`, when `go mod tidy` looks for packages.

```go
package main

import (
    "fmt"
    "log"

    "github.com/buildkite/buildkite-sdk/sdk/go/sdk/buildkite"
)

func main() {
    pipeline := buildkite.Pipeline{}

    pipeline.AddStep(buildkite.CommandStep{
        Command: &buildkite.CommandStepCommand{
            String: buildkite.Value("echo 'Hello, world!'"),
        },
    })

    output, err := pipeline.ToYAML()
    if err != nil {
        log.Fatal(err)
    }

    fmt.Println(output)
}
```
{: codeblock-file="cmd/pipeline/main.go"}

Preview the pipeline locally:

```bash
go run ./cmd/pipeline
```

The generator prints this YAML:

```yaml
steps:
  - command: echo 'Hello, world!'
```

For JSON output, replace `pipeline.ToYAML()` with `pipeline.ToJSON()`.

#### Upload the generated pipeline

Add this step to `.buildkite/pipeline.yml`. The `go run` command downloads missing dependencies and compiles the generator before running it.

```yaml
steps:
  - label: "\:pipeline\: Upload dynamic pipeline steps"
    command: |
      set -euo pipefail
      go run ./cmd/pipeline | buildkite-agent pipeline upload
```
{: codeblock-file=".buildkite/pipeline.yml"}

Commit `cmd/pipeline/main.go`, `.buildkite/pipeline.yml`, `go.mod`, and `go.sum`, then push your changes. [Run a build and check the generated step](#verify-the-upload).

### API documentation

For details about the available step types, see the [Go SDK package reference](https://pkg.go.dev/github.com/buildkite/buildkite-sdk/sdk/go/sdk/buildkite).

## Ruby

Use [Ruby](https://www.ruby-lang.org/en/) 3.0 or later and [Bundler](https://bundler.io/) on your machine and your Buildkite agent.

### Installing

If your repository doesn't have a `Gemfile`, run `bundle init` first. Then add the SDK:

```bash
bundle add buildkite-sdk
```

### Using

Save this generator as `.buildkite/dynamic_pipeline.rb`. Use strings for the step keys. Ruby serializes symbol keys such as `:command` with a leading colon that the agent doesn't recognize.

```ruby
require "buildkite"

pipeline = Buildkite::Pipeline.new

pipeline.add_step(
  "label" => "Greet",
  "command" => "echo 'Hello, world!'"
)

puts pipeline.to_yaml
```
{: codeblock-file=".buildkite/dynamic_pipeline.rb"}

Preview the pipeline locally:

```bash
bundle exec ruby .buildkite/dynamic_pipeline.rb
```

The generator prints this YAML:

```yaml
---
steps:
- label: Greet
  command: echo 'Hello, world!'
```

For JSON output, replace `pipeline.to_yaml` with `pipeline.to_json`.

#### Upload the generated pipeline

Add this step to `.buildkite/pipeline.yml` to install the gems and run the generator:

```yaml
steps:
  - label: "\:pipeline\: Upload dynamic pipeline steps"
    command: |
      set -euo pipefail
      bundle install
      bundle exec ruby .buildkite/dynamic_pipeline.rb | buildkite-agent pipeline upload
```
{: codeblock-file=".buildkite/pipeline.yml"}

Commit both `.buildkite` files, `Gemfile`, and `Gemfile.lock`, then push your changes. [Run a build and check the generated step](#verify-the-upload).

### API documentation

For more detailed API documentation on the Buildkite SDK for Ruby, consult the [Buildkite SDK's Ruby API documentation](https://buildkite.com/docs/sdk/ruby/).

## C Sharp

Use the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) on your machine and your Buildkite agent. The generator runs as a separate C# console application.

### Installing

Create the console project. Add a [patched version of YamlDotNet](https://github.com/advisories/GHSA-r5w3-c3gf-w53h) before installing `Buildkite.Sdk` 0.13.0 to avoid restoring the vulnerable version it requests by default:

```bash
dotnet new console --name DynamicPipeline --output .buildkite
dotnet add .buildkite/DynamicPipeline.csproj package YamlDotNet --version 18.1.2
dotnet add .buildkite/DynamicPipeline.csproj package Buildkite.Sdk --version 0.13.0
```

### Using

Replace the contents of `.buildkite/Program.cs` with this generator. Adding a second file with top-level statements would give the project two entry points.

```csharp
using Buildkite.Sdk;
using Buildkite.Sdk.Schema;

var pipeline = new Pipeline();

pipeline.AddStep(new CommandStep
{
    Command = "echo 'Hello, world!'"
});

Console.WriteLine(pipeline.ToYaml());
```
{: codeblock-file=".buildkite/Program.cs"}

Build the generator, then preview the pipeline locally:

```bash
dotnet build .buildkite/DynamicPipeline.csproj
dotnet run --no-build --project .buildkite/DynamicPipeline.csproj
```

The generator prints this YAML:

```yaml
steps:
- command: echo 'Hello, world!'
```

For JSON output, replace `pipeline.ToYaml()` with `pipeline.ToJson()` and rebuild the generator.

#### Upload the generated pipeline

Add this step to `.buildkite/pipeline.yml`. Building separately keeps compiler warnings out of the YAML that the agent reads.

```yaml
steps:
  - label: "\:pipeline\: Upload dynamic pipeline steps"
    command: |
      set -euo pipefail
      dotnet build .buildkite/DynamicPipeline.csproj
      dotnet run --no-build --project .buildkite/DynamicPipeline.csproj | buildkite-agent pipeline upload
```
{: codeblock-file=".buildkite/pipeline.yml"}

Commit `.buildkite/Program.cs`, `.buildkite/DynamicPipeline.csproj`, and `.buildkite/pipeline.yml`, then push your changes. [Run a build and check the generated step](#verify-the-upload).

### More examples

To try the following step types, replace the `pipeline.AddStep(...)` call in `Program.cs` with an example and rebuild the generator.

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

If your repository has a .NET project or solution at its root, use a [wait step](/docs/pipelines/configure/step-types/wait-step) to run tests only after the build succeeds:

```csharp
pipeline.AddStep(new CommandStep { Label = "Build", Command = "dotnet build" });
pipeline.AddStep(new WaitStep());
pipeline.AddStep(new CommandStep { Label = "Test", Command = "dotnet test" });
```

To continue even if an earlier step fails, replace the wait step with:

```csharp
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

## Verify the upload

1. Configure your pipeline to [load the steps from your repository](/docs/pipelines/configure/defining-steps#step-defaults-pipeline-dot-yml-file).
1. Run a build. After the upload step, look for the generated command step.
1. Open the generated step's job log and check for `Hello, world!`.

## Developing the Buildkite SDK

Since the Buildkite SDK is open source, you can make your own contributions to this SDK. Learn more about how to do this from the [Buildkite SDK's README](https://github.com/buildkite/buildkite-sdk?tab=readme-ov-file#buildkite-sdk).
