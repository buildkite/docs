# Linux and Windows setup for the Elastic CI Stack for AWS with AWS CloudFormation

This guide leads you through getting started with the [Elastic CI Stack for AWS](https://github.com/buildkite/elastic-ci-stack-for-aws) for Linux and Windows using [AWS CloudFormation](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html).

> 📘 Prefer Terraform?
> This guide uses AWS CloudFormation. For the Terraform setup instructions, see the [Terraform setup guide](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/terraform).

The Elastic CI Stack for AWS lets you launch a private, autoscaling [Buildkite agent cluster](/docs/pipelines/security/clusters) in your own AWS account.

<!-- vale off -->

> 📘 Get hands-on
> Read on for detailed instructions, or jump straight in:
> <a href="https://console.aws.amazon.com/cloudformation/home#/stacks/new?stackName=buildkite&templateURL=https://s3.amazonaws.com/buildkite-aws-stack/latest/aws-stack.yml"><%= image "launch-stack.svg", alt: "Launch stack button" %></a>

<!-- vale on -->

## Before you start

You'll need a self-hosted queue for your jobs and an [agent token](/docs/agent/self-hosted/tokens) so the agents on your EC2 instances can connect to the same cluster as your pipeline.

1. Open the [**Agents** page](https://buildkite.com/organizations/-/agents) in Buildkite Pipelines and select your pipeline's cluster.
1. On **Queues**, note the key of the self-hosted queue you want to use. If you already have a self-hosted queue called `default`, you can use it for this walkthrough. To run jobs on this stack only, [create a separate self-hosted queue](/docs/agent/queues/managing#create-a-self-hosted-queue).
1. If you don't already have a token for this cluster, select **Agent Tokens** > **New Token**. Enter a description, such as `Elastic CI Stack for AWS`, and check that **Queue access** includes your queue. Select **Create Token**.

> 📘 Save your agent token
> Buildkite Pipelines shows the token value only once. Copy it now and save it securely. If you no longer have the value of an existing token, [create a new token](/docs/agent/self-hosted/tokens#create-a-token-using-the-buildkite-interface).

Sign in to AWS with permission to create the stack and its resources, including AWS Identity and Access Management (IAM) roles. You can also use a [CloudFormation service role](#cloudformation-service-role).

For a Linux stack, you're ready to [launch the stack in CloudFormation](#launching-the-stack) or [use the AWS CLI](#before-you-start-using-the-aws-cli). For Windows, choose a Windows Server version first.

### Choosing an operating system

Most Elastic CI Stack for AWS features are supported on both Linux and Windows. The following [Amazon Machine Images (AMIs)](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/AMIs.html) are available by default in all supported regions. The operating system and architecture will be selected based on the values provided for the `InstanceOperatingSystem` and `InstanceTypes` parameters:

- Amazon Linux 2023 (64-bit x86)
- Amazon Linux 2023 (64-bit ARM, Graviton)
- Windows Server 2022 (64-bit x86)
- Windows Server 2025 (64-bit x86)

### Choosing a Windows Server version

Windows instances run Windows Server 2022 by default. To run Windows Server 2025 instead, set `InstanceOperatingSystem` to `windows` and the `WindowsServerVersion` parameter to `2025`. The `WindowsServerVersion` parameter has no effect on Linux instances. Existing stacks keep running Windows Server 2022 unless you set `WindowsServerVersion` to `2025`. A stack that sets `ImageId` or `ImageIdParameter` uses that AMI and ignores `WindowsServerVersion`. A stack with a custom Windows Server 2022 AMI therefore stays on Windows Server 2022. If you deploy the stack with Terraform, see [Choosing a Windows Server version](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/terraform#configuration-choosing-a-windows-server-version) in the Terraform deployment guide.

Windows Server 2025 AMIs are available in the released templates of Elastic CI Stack for AWS v7.12.0 and later. To use Windows Server 2025 with an existing stack, [update your stack](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/managing-elastic-ci-stack#updating-your-stack) to v7.12.0 or later before setting `WindowsServerVersion` to `2025`. Templates published from the `main` branch or other branches don't include a Windows Server 2025 AMI. To use Windows Server 2025 with one of those templates, [create a custom AMI](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/creating-custom-amis) and set it with the `ImageId` or `ImageIdParameter` parameter.

The Windows Server 2025 AMIs boot in UEFI mode. Each value of `InstanceTypes` must therefore be a Nitro-based instance type that supports UEFI. Amazon EC2 rejects launches on Xen-based instance types, such as `t2`, `m4`, `c4`, and `r4`, and on bare metal instance types, with the error `Only instance types built on the Nitro System support UEFI`. A few other Nitro-based instance types, such as `dl1`, `g4ad`, `p4`, and `vt1`, also don't support UEFI. To check an instance type, see [Determine the supported boot modes of an EC2 instance type](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-type-boot-mode.html). If you use an instance type without UEFI support, switch to a supported instance type before setting `WindowsServerVersion` to `2025`, or keep Windows Server 2022.

A Windows Server 2025 instance can run both `ltsc2025` and `ltsc2022` Windows container images with process isolation. Learn more about which container images each Windows Server version supports in Microsoft's [Windows container version compatibility](https://learn.microsoft.com/en-us/virtualization/windowscontainers/deploy-containers/version-compatibility) guide. Hyper-V isolation is not supported. The Windows AMIs don't install the Hyper-V role, and Hyper-V isolation did not work in Buildkite testing. Running Hyper-V on a virtual instance also requires [nested virtualization](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/amazon-ec2-nested-virtualization.html), which only some instance types support.

Microsoft recommends keeping both the container host and the container images up to date, so update your stack to new releases and rebuild your container images as Microsoft publishes updated base images.

### Using the AWS CLI

To use the [AWS CLI](https://aws.amazon.com/cli/) instead of the [CloudFormation console](#launching-the-stack):

1. Download [`config.json.example`](https://github.com/buildkite/elastic-ci-stack-for-aws/blob/main/config.json.example) and rename it to `config.json`.
1. Open `config.json` and replace `<insert-your-token>` with the agent token you copied earlier. Keep this file out of version control. For Linux agents on the `default` queue, you don't need to change anything else.

    To use another queue or run Windows agents, add the corresponding parameters to `config.json`. For example, this configuration launches Windows agents on a queue called `windows`:

    ```json
    [
      {
        "ParameterKey": "BuildkiteAgentToken",
        "ParameterValue": "YOUR_AGENT_TOKEN"
      },
      {
        "ParameterKey": "BuildkiteQueue",
        "ParameterValue": "windows"
      },
      {
        "ParameterKey": "InstanceOperatingSystem",
        "ParameterValue": "windows"
      }
    ]
    ```

    If you use [AWS Systems Manager Parameter Store](#launching-the-stack-using-a-stored-agent-token), replace `BuildkiteAgentToken` with `BuildkiteAgentTokenParameterStorePath` and use the parameter path as the value.

1. Run the following command in the directory containing `config.json`:

    ```bash
    aws cloudformation create-stack \
      --output text \
      --stack-name buildkite \
      --template-url "https://s3.amazonaws.com/buildkite-aws-stack/latest/aws-stack.yml" \
      --capabilities CAPABILITY_NAMED_IAM CAPABILITY_AUTO_EXPAND \
      --parameters file://config.json
    ```

1. The AWS CLI returns the stack ID. [Check the stack status and run a test build](#verifying-the-stack).

## Launching the stack

Have your [queue key and agent token](#before-you-start) handy. Select **Launch Stack** to open the **Create stack** page in AWS CloudFormation with the latest Elastic CI Stack for AWS template already selected:

<a href="https://console.aws.amazon.com/cloudformation/home#/stacks/new?stackName=buildkite&templateURL=https://s3.amazonaws.com/buildkite-aws-stack/latest/aws-stack.yml"><%= image "launch-stack.svg", alt: "Launch Stack in AWS CloudFormation" %></a>

1. Check that you're in the AWS Region where you want to run your agents. Under **Specify template**, check that **Amazon S3 URL** points to the following template, then select **Next**:

    <%= image "aws-select-template.png", width: 984/2, height: 188/2, alt: "Amazon S3 URL set to https://s3.amazonaws.com/buildkite-aws-stack/latest/aws-stack.yml" %>

1. On **Specify stack details**, give your stack a name or keep the suggested name, `buildkite`.
1. Scroll down to **Base Configuration**. Paste the token you copied earlier into `BuildkiteAgentToken`. If you already store your token in AWS Systems Manager, [use the parameter path instead](#launching-the-stack-using-a-stored-agent-token).
1. In `BuildkiteQueue`, leave `default` if that's your queue key. Otherwise, enter the key of the self-hosted queue you chose earlier.
1. Under **Instance Configuration**, leave `InstanceOperatingSystem` set to `linux` for Linux agents. For Windows agents, select `windows` and [choose your Windows Server version](#before-you-start-choosing-a-windows-server-version).

    You can leave the other [stack parameters](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/configuration-parameters) at their defaults for this walkthrough. Select **Next**.

1. On **Configure stack options**, scroll down to **Capabilities**. Select the checkboxes to acknowledge that CloudFormation can:
    * Create IAM resources.
    * Create IAM resources with custom names.
    * Expand macros in the template (`CAPABILITY_AUTO_EXPAND`).

1. Select **Next**. On **Review and create**, check your stack name, queue key, and operating system, then select **Submit**.

CloudFormation starts creating your stack. You can now [check its progress](#verifying-the-stack).

### Using a stored agent token

If your agent token is in AWS Systems Manager Parameter Store, leave `BuildkiteAgentToken` blank. Set `BuildkiteAgentTokenParameterStorePath` to the parameter path, for example, `/buildkite/agent-token`.

If you encrypted the token with a customer-managed key in AWS Key Management Service (AWS KMS), also set `BuildkiteAgentTokenParameterStoreKMSKey` to the key ID. Make sure the key policy allows the agent instances and the scaler to decrypt the token.

## Verifying the stack

In the [CloudFormation console](https://console.aws.amazon.com/cloudformation/home), select your stack. Open **Events** to follow along as CloudFormation creates each resource. When the stack is ready, **Stack info** shows the following status:

<%= image "elastic-ci-stack.png", width: 474/2, height: 146/2, alt: "CloudFormation stack status: CREATE_COMPLETE" %>

> 📘 No agents connected yet?
> By default, `MinSize` is `0`. The stack waits until a job targets your queue before it starts an EC2 instance.

When the status is `CREATE_COMPLETE`, run a test build:

1. Open a pipeline in the same cluster and select **Pipeline settings** > **Edit steps**.
1. Add the following command step directly in the YAML editor. If you used a different queue, replace `default` with the value you entered for `BuildkiteQueue`.

    ```yaml
    steps:
      - command: echo "Hello from the Elastic CI Stack"
        agents:
          queue: "default"
    ```

1. Select **Save Steps**, then start a build and open the job. The job may wait in the queue while the first instance starts.
1. Check the job log for `Hello from the Elastic CI Stack`. If other agents share the queue, check which agent ran the job. To test the new stack in isolation, [target a queue](/docs/agent/queues#targeting-a-queue-from-a-pipeline) that only this stack serves.

## CloudFormation service role

If you want to explicitly specify the actions AWS CloudFormation can perform on
your behalf when deploying the Elastic CI Stack for AWS, you can create your
stack using an IAM User or Role that has been granted limited permissions, or
use an [AWS CloudFormation service role](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-iam-servicerole.html).

The Elastic CI Stack for AWS repository contains an experimental
[service role template](https://github.com/buildkite/elastic-ci-stack-for-aws/blob/-/templates/service-role.yml).
This template creates an IAM Role and set of IAM Policies with the IAM Actions
necessary to create, update, and delete a CloudFormation Stack created with the
Elastic CI Stack for AWS template.

The IAM role created by this template is used to create and delete AWS CloudFormation stacks in the
test suite, but it is likely that the permissions needed for some stack parameter permutations are
missing.

This template can be deployed as is, or used as the basis for your own
CloudFormation service role.


### Deploying the service role template

With a copy of the Elastic CI Stack for AWS repository, the service role
template can be deployed using the [AWS CLI](https://aws.amazon.com/cli/):

```bash
aws cloudformation deploy \
	--template-file templates/service-role.yml \
	--stack-name buildkite-elastic-ci-stack-service-role \
	--capabilities CAPABILITY_IAM
```

Once the stack has been created, the role ARN (Amazon Resource Name) can be retrieved using:

```bash
aws cloudformation describe-stacks \
	--stack-name buildkite-elastic-ci-stack-service-role \
	--query "Stacks[0].Outputs[?OutputKey=='RoleArn'].OutputValue" \
	--output text
```

This role ARN can be passed to an `aws cloudformation create-stack` invocation
as a value for the `--role-arn` flag.

## Related content

To gain a better understanding of how Elastic CI Stack for AWS works and how to use it most effectively and securely, check out the following resources:

- [Running Buildkite agent on AWS](/docs/agent/aws)
- [GitHub repo for Elastic CI Stack for AWS](https://github.com/buildkite/elastic-ci-stack-for-aws)
- [Configuration parameters for Elastic CI Stack for AWS](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/configuration-parameters)
- [Using AWS Secrets Manager](/docs/agent/self-hosted/aws/elastic-ci-stack/ec2-linux-and-windows/security#using-aws-secrets-manager-in-the-elastic-ci-stack-for-aws)
