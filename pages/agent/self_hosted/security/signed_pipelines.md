# Signed pipelines

Signed pipelines are a security feature where pipelines are cryptographically signed when uploaded to Buildkite. Agents then verify the signature before running the job. If an agent detects a signature mismatch, it'll refuse to run the job.

Maintaining a strong security boundary is important to Buildkite and informs how we design features. It's also a key reason people choose Buildkite over other CI/CD tools. Signing pipelines improves your security posture by ensuring agents don't run jobs where a malicious actor has modified the instructions. This moves you towards zero-trust CI/CD by further isolating you from Buildkite itself being compromised. Signed pipelines can be enabled on self-hosted agents and are not available on Buildkite hosted agents.

The signature guarantees the origin of jobs by asserting:

- The jobs were uploaded from a trusted source.
- The jobs haven't been modified after upload.

These signatures mean that if a threat actor could modify a job in flight, the agent would refuse to run it due to mismatched signatures.

<details>
  <summary>🤔 I think I've seen this before...</summary>
  <p>This work is inspired by the <a href="https://github.com/buildkite/buildkite-signed-pipeline"><code>buildkite-signed-pipeline</code></a> tool, which you could add to your agent instances. It had a similar idea—signing steps before they're uploaded to Buildkite, then verifying them when they're run. However, it had some limitations, including:</p>
  <ul>
    <li>It had to be installed on every agent instance, leading to more configuration.</li>
    <li>It only supported symmetric signatures (using HMAC-SHA256), meaning that every verifier could also sign uploads.</li>
    <li>It couldn't sign <a href="/docs/pipelines/configure/workflows/build-matrix">matrix steps</a>.</li>
  </ul>
  <p>This newer version of pipeline signing is built right into the agent and addresses all of these limitations. Being built into the agent, it's also easier to configure and use.</p>
  <p>Many thanks to <a href="https://www.seek.com.au/">SEEK</a>, who we collaborated with on the older version of the tool, and whose prior art has been instrumental in the development of this newer version.</p>
</details>

## Pipeline signatures

Pipeline signatures establish that important aspects of steps haven't been changed since they were uploaded.

The following fields are included in the signature for each step:

- **Commands.**
- **Environment variables defined in the pipeline YAML.** Environment variables set by the agent, hooks, or the user's shell are _not_ signed, and can override the environment a step's command is started with.
- **Plugins and plugin configuration.**
- **Matrix configuration.** The matrix configuration is signed as a whole rather than each individual matrix job. This means the signature is the same for each job in the matrix. When signatures are verified for matrix jobs, the agent double-checks that the job it received is a valid construction of the matrix and that the signature matches the matrix configuration.
- **The repository the commands are running in.** This prevents you from copying a signed step from one repository to another.

> 📘 Compatibility with pipeline templates
> [Pipeline templates](/docs/pipelines/governance/templates) are designed to be used across multiple pipelines and therefore, repositories. Due to the inclusion of repositories in step signatures, signed steps cannot be used with pipeline templates.

## Enabling signed pipelines on your agents

You'll need to configure your agents and update pipeline definitions to enable signed pipelines.

Behind the scenes, signed pipelines use [JSON Web Signing (JWS)](https://datatracker.ietf.org/doc/html/rfc7797) to generate signatures. There are four options for creation of keys used with JWS, these are:

- [Self-managed key pairs](#self-managed-key-creation)
- [AWS KMS managed keys](#aws-kms-managed-key-setup)
- [GCP KMS managed keys](#gcp-kms-managed-key-setup)
- [HashiCorp Vault Transit managed keys](#hashicorp-vault-transit-managed-key-setup)

## Self-managed key creation

You'll need to generate a [JSON Web Key Set (JWKS)](https://datatracker.ietf.org/doc/html/rfc7517) to sign and verify your pipelines with, then configure your agents to use those keys.

### Step 1: Generate a key pair

Luckily, the agent has you covered! A JWKS generation tool is built into the agent, which you can use to generate a key pair. To use it, you'll need to [install the agent on your machine](/docs/agent/self-hosted/install), and then run:

```bash
buildkite-agent tool keygen --alg <algorithm> --key-id <key-id>
```

Replacing the following:

- `<algorithm>` with the signing algorithm you want to use.
- `<key-id>` with the key ID you want to use.

Both the algorithm and key ID are optional. If `alg` isn't provided, the agent defaults to `ES512`. Agent versions earlier than 4.18.0 default to `EdDSA`. If `key-id` isn't provided, the agent generates a random one.

For example, to generate an `ES512` key pair, which uses the P-521 elliptic curve, with a key ID of `my-key-id`, you'd run:

```bash
buildkite-agent tool keygen --alg ES512 --key-id my-key-id
```

The agent generates a JWKS key pair in your current directory: one private and one public. You can then use these keys to sign and verify your pipelines.

Note that the value of `--alg` must be a valid [JSON Web Signing Algorithm](https://datatracker.ietf.org/doc/html/rfc7518#section-3), and that the agent does not support all JWA signing algorithms. At the time of writing, the agent supports:

- `ES512` (the default)
- `PS512`
- `EdDSA` (not recommended for new keys, see [Moving off weakened keys](#moving-off-weakened-keys))

For an up-to-date list of supported algorithms, run:

```sh
buildkite-agent tool keygen --help
```

Also note that the default `ES512` algorithm and the `PS512` algorithm are nondeterministic, which means that they will generate different signatures each time they are used. This feature can be desirable for dynamically generated pipelines, but may make it difficult to detect drift when the signed result is persisted—for example, when using the [Terraform provider](https://registry.terraform.io/providers/buildkite/buildkite/latest/docs/data-sources/signed_pipeline_steps).

When you generate a `PS512` key, agent version 4.18.0 and later generate a 4096-bit RSA key. Earlier versions generate 2048-bit RSA keys, which the agent now [warns about](#moving-off-weakened-keys-warnings-about-weakened-keys).

<details>
  <summary>Why don't self-managed keys support RSASSA-PKCS1 v1.5 signatures?</summary>
  <p>In short, RSASSA-PKCS1 v1.5 signatures are less secure than the newer RSA-PSS signatures. While RSASSA-PKCS1 v1.5 signatures are still relatively secure, we want to encourage our users to use the most secure algorithms possible, so self-managed RSA keys must use RSA-PSS signatures. The exception is GCP KMS keys, which can also use the RSASSA-PKCS1 v1.5 algorithms listed in <a href="#gcp-kms-managed-key-setup-step-1-create-a-kms-key">Step 1 of the GCP KMS setup</a>. For new keys, we recommend ES512.</p>
</details>

#### Algorithm options

When using signed pipelines, we recommend having multiple disjoint pools of agents, each using a different [queue](/docs/agent/queues). One pool should be the _uploaders_ and have access to the private keys. Another pool should be the _runners_ and have access to the public keys. This creates a security boundary between the agents that upload and sign pipelines and the agents that run jobs and verify signatures.

Regarding your specific algorithm choice, we recommend `ES512`, which is the default when running `buildkite-agent tool keygen`. `PS512` keys of 3072 bits or more are also fine. Avoid `EdDSA` for new keys. The agent [warns about](#moving-off-weakened-keys-warnings-about-weakened-keys) `EdDSA` keys, because recent advances in cryptanalysis may have weakened the 256-bit elliptic curve that they use.

### Step 2: Configure the agents

Next, you need to configure your agents to use the keys you generated. On agents that upload pipelines, add the following to the agent's config file:

```ini
signing-jwks-file=<path to private key set>
signing-jwks-key-id=<the key id you generated earlier>
verification-jwks-file=<path to public key set>
```

This ensures that whenever those agents upload steps to Buildkite, they'll generate signatures using the private key you generated earlier. It also ensures that those agents verify the signatures of any steps they run, using the public key.

```ini
verification-failure-behavior=warn
```

This setting determines the Buildkite agent's response when it receives a job without a proper signature, and also specifies how strictly the agent should enforce signature verification for incoming jobs. The agent will warn about missing or invalid signatures, but will still proceed to execute the job. If not explicitly specified, the default behavior is `block`, which prevents any job without a valid signature from running, ensuring a secure pipeline environment by default.

On instances that verify jobs, add:

```ini
verification-jwks-file=<path to verification keys>
```

### Step 3: Sign all steps

So far, you've configured agents to sign and verify any steps they upload and run. However, you also define steps in a pipeline's settings through the Buildkite dashboard. For example, teams commonly use a single step in the Pipeline Settings to upload a pipeline definition from [a YAML file in the repository](/docs/pipelines/configure/defining-steps#step-defaults-pipeline-dot-yml-file). These steps should also be signed.

> 🚧 Non-YAML steps
> You must use YAML to sign steps configured in the Pipeline Settings page. If you don't use YAML, you'll need to [migrate to YAML steps](/docs/pipelines/tutorials/pipeline-upgrade) before continuing.

To sign steps configured in the Pipeline Settings page, you need to add static signatures to the YAML. To do this, run:

```sh
buildkite-agent tool sign \
  --graphql-token <token> \
  --jwks-file <path to signing jwks> \
  --jwks-key-id <signing key id> \
  --organization-slug <org slug> \
  --pipeline-slug <pipeline slug> \
  --update
```

Replacing the following:

- `<token>` with a Buildkite GraphQL token that has the `write_pipelines` scope.
- `<path to signing jwks>` with the path to the private key set you generated earlier.
- `<signing key id>` with the key ID from earlier.
- `<org slug>` with the slug of the organization the pipeline is in.
- `<pipeline slug>` with the slug of the pipeline you want to sign.

This will download the pipeline definition using the Buildkite GraphQL API, sign all steps, and upload the signed pipeline definition back to Buildkite.

### Rotating signing keys

Regularly rotating signing and verification keys is good security practice, as it reduces the impact of a compromised key. Because signed pipelines use JWKS as their key format, rotating keys is easy.

To rotate your keys:

1. [Generate a new key pair](#self-managed-key-creation-step-1-generate-a-key-pair).
1. Add the new keys to your existing key sets. Be careful not to mix public and private keys.
1. Update the `signing-key-id` on your signing agents to use the new key ID.

The verifying agents will automatically use the public key with the matching key ID, if it's present.

To move from one algorithm to another, for example from `EdDSA` to `ES512`, follow the same process. Once your pipelines are re-signed, remove the old public key from the verification key set of every verifying agent, and restart those agents. Agents accept jobs signed with any key in that set, and only read the set when they start.

## AWS KMS managed key setup

AWS Key Management Service (AWS KMS) is a web service that securely protects cryptographic keys, when using this service with signed pipelines the agent never has access to the private key used to sign pipelines, with calls going with the KMS API.

### Step 1: Create a KMS key

AWS KMS has a myriad of options when creating keys, for pipeline signing we require that you use some specific settings.

1. The key type must be Asymmetric and have a usage type of `SIGN_VERIFY`.
2. The key spec must be one of the supported key specs listed below. The `ECC_NIST_P521` key spec is recommended. The `ECC_NIST_P256` key spec is the only key spec that works on agent versions earlier than 4.15.0.

If you're using the AWS CLI the key can be created as follows:

```bash
aws kms create-key --key-spec ECC_NIST_P521 --key-usage SIGN_VERIFY
```

Once created you can retrieve the key identifier, this will be a UUID, for example `1234abcd-12ab-34cd-56ef-1234567890ab`.

Optionally you can create a key alias, or friendly name for the key as follows:

```bash
aws kms create-alias \
  --alias-name alias/example-alias \
  --target-key-id 1234abcd-12ab-34cd-56ef-1234567890ab
```

#### Supported key specs

The agent reads the algorithm from the key spec and selects the matching JWS algorithm for signatures. The following AWS KMS key specs are supported:

AWS KMS key spec | JWS algorithm
---------------- | -------------
`ECC_NIST_P256`  | `ES256`
`ECC_NIST_P384`  | `ES384`
`ECC_NIST_P521`  | `ES512`
{: class="two-column"}

The agent doesn't support RSA keys from AWS KMS. The agent [warns about](#moving-off-weakened-keys-warnings-about-weakened-keys) `ECC_NIST_P256` keys, because recent advances in cryptanalysis may have weakened 256-bit elliptic curves.

> 🚧 Key specs other than ECC_NIST_P256 require agent version 4.15.0 or later
> Agent versions earlier than 4.15.0 only support `ECC_NIST_P256` keys. On these versions, configuring a key with any other key spec stops the agent from starting, and causes `buildkite-agent pipeline upload` and `buildkite-agent tool sign` to fail with an `unsupported key spec` error. If any of your agents run a version earlier than 4.15.0, use an `ECC_NIST_P256` key.

### Step 2: Configure the agents

Next, you need to configure your agents to use the KMS key you created. On agents that upload pipelines, add the following to the agent's config file:

```ini
signing-aws-kms-key=<key id or alias>
```

This ensures that whenever those agents upload steps to Buildkite, they'll generate signatures using the private key you generated earlier. It also ensures that those agents verify the signatures of any steps they run, using the public key.

```ini
verification-failure-behavior=warn
```

This setting determines the Buildkite agent's response when it receives a job without a proper signature, and also specifies how strictly the agent should enforce signature verification for incoming jobs. The agent will warn about missing or invalid signatures, but will still proceed to execute the job. If not explicitly specified, the default behavior is `block`, which prevents any job without a valid signature from running, ensuring a secure pipeline environment by default.

### Step 3: Sign all steps

To sign steps configured in the Pipeline Settings page, you need to add static signatures to the YAML. To do this, run:

```sh
buildkite-agent tool sign \
  --graphql-token <token> \
  --signing-aws-kms-key <key id or alias> \
  --organization-slug <org slug> \
  --pipeline-slug <pipeline slug> \
  --update
```

Replacing the following:

- `<token>` with a Buildkite GraphQL token that has the `write_pipelines` scope.
- `<key id or alias>` with the AWS KMS key ID or alias created earlier.
- `<org slug>` with the slug of the organization the pipeline is in.
- `<pipeline slug>` with the slug of the pipeline you want to sign.

### Step 4: Assign IAM permissions to your agents

There are two common roles for agents when using signed pipelines, these being those that sign and upload pipelines, and those that verify steps. To follow least privilege best practice you should restrict access to the KMS key using IAM to specific actions as seen below.

For agents which will sign and verify pipelines the following IAM Actions are required.

- kms:Sign
- kms:Verify
- kms:GetPublicKey

For agents which only verify pipelines the following IAM Actions are required.

- kms:Verify
- kms:GetPublicKey

## GCP KMS managed key setup

Google Cloud Key Management Service (GCP KMS) securely protects cryptographic keys. When using this service with signed pipelines, the agent never has access to the private key used to sign pipelines. Signing requests are sent to the GCP KMS API, and the agent downloads only the public key to verify signatures locally.

GCP KMS support for signed pipelines requires Buildkite agent version 3.121.0 or later.

### Step 1: Create a KMS key

GCP KMS has many options when creating keys. For pipeline signing, the key must use the following settings:

1. The key purpose must be asymmetric signing (`ASYMMETRIC_SIGN`).
1. The key algorithm must be one of the supported key algorithms listed below. The `EC_SIGN_P384_SHA384` algorithm is recommended, because GCP KMS doesn't offer the P-521 curve. The `EC_SIGN_P256_SHA256` algorithm is the only algorithm that works on agent versions earlier than 3.136.0.

If you're using the Google Cloud CLI, the key ring and key can be created as follows:

```bash
gcloud kms keyrings create example-keyring --location global

gcloud kms keys create example-signing-key \
  --keyring example-keyring \
  --location global \
  --purpose asymmetric-signing \
  --default-algorithm ec-sign-p384-sha384
```

Unlike AWS KMS, the agent identifies a GCP KMS key by the full resource name of a specific _key version_, in the format:

```text
projects/<project>/locations/<location>/keyRings/<key ring>/cryptoKeys/<key>/cryptoKeyVersions/<version>
```

For example, the first version of the key created above has the resource name `projects/example-project/locations/global/keyRings/example-keyring/cryptoKeys/example-signing-key/cryptoKeyVersions/1`. To list the versions of a key and their resource names, run:

```bash
gcloud kms keys versions list \
  --key example-signing-key \
  --keyring example-keyring \
  --location global
```

#### Supported key algorithms

The agent reads the algorithm from the key version and selects the matching JWS algorithm for signatures. The following GCP KMS algorithms are supported:

GCP KMS algorithm              | JWS algorithm
------------------------------ | -------------
`EC_SIGN_P256_SHA256`          | `ES256`
`EC_SIGN_P384_SHA384`          | `ES384`
`RSA_SIGN_PSS_2048_SHA256`     | `PS256`
`RSA_SIGN_PSS_3072_SHA256`     | `PS256`
`RSA_SIGN_PSS_4096_SHA256`     | `PS256`
`RSA_SIGN_PSS_4096_SHA512`     | `PS512`
`RSA_SIGN_PKCS1_2048_SHA256`   | `RS256`
`RSA_SIGN_PKCS1_3072_SHA256`   | `RS256`
`RSA_SIGN_PKCS1_4096_SHA256`   | `RS256`
`RSA_SIGN_PKCS1_4096_SHA512`   | `RS512`
{: class="two-column"}

The agent refuses to start if the key version uses any other algorithm.

The agent [warns about](#moving-off-weakened-keys-warnings-about-weakened-keys) `EC_SIGN_P256_SHA256` keys, because recent advances in cryptanalysis may have weakened 256-bit elliptic curves, and about the 2048-bit RSA algorithms, which are below the recommended minimum RSA key size of 3072 bits.

> 🚧 Algorithms other than EC_SIGN_P256_SHA256 require agent version 3.136.0 or later
> Agent versions 3.121.0 to 3.135.0 always verify GCP KMS signatures as `ES256`, regardless of the key's algorithm. On these versions, jobs signed with any key other than `EC_SIGN_P256_SHA256` fail verification and are blocked by default. If any of your agents run a version earlier than 3.136.0, use an `EC_SIGN_P256_SHA256` key.

### Step 2: Configure the agents

Next, you need to configure your agents to use the KMS key version you created. On agents that upload pipelines, add the following to the agent's config file:

```ini
signing-gcp-kms-key=<key version resource name>
```

Replace `<key version resource name>` with the full resource name of the key version from the previous step. You can also set this value using the `BUILDKITE_AGENT_SIGNING_GCP_KMS_KEY` environment variable or the `--signing-gcp-kms-key` flag on `buildkite-agent start`.

This ensures that whenever those agents upload steps to Buildkite, they'll generate signatures using the private key held in GCP KMS. It also ensures that those agents verify the signatures of any steps they run, using the public key of the same key version.

The agent authenticates to GCP KMS using [Application Default Credentials](https://cloud.google.com/docs/authentication/application-default-credentials). On Compute Engine or GKE, this is usually the service account attached to the instance or workload. Elsewhere, set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable to the path of a service account key file.

```ini
verification-failure-behavior=warn
```

This setting determines the Buildkite agent's response when it receives a job without a proper signature, and also specifies how strictly the agent should enforce signature verification for incoming jobs. The agent will warn about missing or invalid signatures, but will still proceed to execute the job. If not explicitly specified, the default behavior is `block`, which prevents any job without a valid signature from running, ensuring a secure pipeline environment by default.

On agents that only verify jobs, add the same `signing-gcp-kms-key` setting. These agents only need permission to read the public key, as described in [Step 4](#gcp-kms-managed-key-setup-step-4-assign-iam-permissions-to-your-agents).

### Step 3: Sign all steps

To sign steps configured in the Pipeline Settings page, you need to add static signatures to the YAML. To do this, run:

```sh
buildkite-agent tool sign \
  --graphql-token <token> \
  --signing-gcp-kms-key <key version resource name> \
  --organization-slug <org slug> \
  --pipeline-slug <pipeline slug> \
  --update
```

Replacing the following:

- `<token>` with a Buildkite GraphQL token that has the `write_pipelines` scope.
- `<key version resource name>` with the full resource name of the GCP KMS key version created earlier.
- `<org slug>` with the slug of the organization the pipeline is in.
- `<pipeline slug>` with the slug of the pipeline you want to sign.

The `buildkite-agent tool sign` and `buildkite-agent pipeline upload` commands also read the key version resource name from the `BUILDKITE_AGENT_GCP_KMS_KEY` environment variable.

### Step 4: Assign IAM permissions to your agents

There are two common roles for agents when using signed pipelines, these being those that sign and upload pipelines, and those that verify steps. To follow least privilege best practice, grant each group of agents only the IAM permissions it needs on the KMS key.

For agents which sign and verify pipelines, the following permissions are required:

- `cloudkms.cryptoKeyVersions.useToSign`
- `cloudkms.cryptoKeyVersions.viewPublicKey`

The predefined `roles/cloudkms.signerVerifier` role includes both permissions. The `roles/cloudkms.signer` role alone is not enough, because the agent fetches the public key when it starts.

For agents which only verify pipelines, the following permission is required:

- `cloudkms.cryptoKeyVersions.viewPublicKey`

The predefined `roles/cloudkms.publicKeyViewer` role includes this permission. Verification happens locally on the agent using the public key, so verifying agents don't call the GCP KMS sign or verify operations.

For example, to grant a service account permission to sign and verify using the key created earlier, run:

```bash
gcloud kms keys add-iam-policy-binding example-signing-key \
  --keyring example-keyring \
  --location global \
  --member serviceAccount:buildkite-uploader@example-project.iam.gserviceaccount.com \
  --role roles/cloudkms.signerVerifier
```

### Rotating GCP KMS keys

Because the agent is configured with a specific key version, creating a new key version in GCP KMS does not change which key the agents use. To rotate to a new key version:

1. Create a new key version in GCP KMS.
1. Update `signing-gcp-kms-key` on your signing and verifying agents to the new key version resource name, and restart them.
1. Re-sign any static steps configured in the Pipeline Settings page using the new key version, as described in [Step 3](#gcp-kms-managed-key-setup-step-3-sign-all-steps).

Each agent trusts only the public key of the key version it is configured with. Until every agent has been updated, jobs signed with one key version are rejected by agents configured with the other. To avoid failed jobs, rotate keys during a maintenance window, or temporarily set `verification-failure-behavior=warn` on verifying agents while the rollout completes.

## HashiCorp Vault Transit managed key setup

To sign pipelines with Vault Transit, use Buildkite agent version 4.24.0 or later on agents that upload pipelines.

HashiCorp Vault's [Transit secrets engine](https://developer.hashicorp.com/vault/docs/secrets/transit) can sign pipelines without the agent ever holding the private key. Signing requests go to Vault's API, and the agent verifies signatures locally using a public JWKS file, so verifying agents don't need Vault credentials or connectivity.

Only ECDSA P-256 Transit keys are supported, which sign using the `ES256` JWS algorithm. The agent [warns about](#moving-off-weakened-keys-warnings-about-weakened-keys) `ES256` keys, because recent advances in cryptanalysis may have weakened the 256-bit elliptic curve that they use.

### Step 1: Create a Vault Transit key

Create a dedicated, non-exportable Transit key for pipeline signing:

```bash
vault write ci/transit/keys/pipeline type=ecdsa-p256 exportable=false
```

Scope the Vault policy for your uploading agents to the minimum access needed: read access to the key path, and update access to the key's `sign` path. Keep Vault connection settings, such as the Vault address and a short-lived, scoped Vault token, in the uploading agent's own environment rather than in the pipeline definition.

On agents configured with `signing-vault-transit-key`, job environments and secret mappings can't set `BUILDKITE_AGENT_SIGNING_VAULT_TRANSIT_KEY`, or override the agent's Vault connection, proxy, or CA settings. This means a job `secrets` mapping such as `secrets: [VAULT_TOKEN]` fails on those agents. Agents that only verify signatures aren't subject to these restrictions. This protects the signing agent's Vault credentials from the pipelines it signs, but it doesn't restrict what hooks, plugins, or job code can otherwise do, so avoid sharing a single long-lived `VAULT_TOKEN` across an agent's whole environment.

### Step 2: Publish the verification key

Agents verify Vault Transit signatures using a local JWKS file, just as they do with [self-managed keys](#self-managed-key-creation). Fetch the public key for the pinned Transit key version, convert it to a JWK, and add it to the JWKS file. Set these fields on the public JWK:

- `alg`: Set this to `ES256`. The agent won't start if a verification key omits `alg`.
- `kid`: Use the [RFC 7638](https://datatracker.ietf.org/doc/html/rfc7638) JWK thumbprint so it matches the `kid` in the signature header. Don't use the Vault key name or version.

### Step 3: Configure the agents

Next, configure your agents to use the Transit key you created. On agents that upload pipelines, add the following to the agent's config file, referencing a specific key version (`latest` isn't accepted):

```ini
signing-vault-transit-key=ci/transit/keys/pipeline@1
verification-jwks-file=<path to public key set>
```

This setting can't be combined with `signing-jwks-file`, `signing-aws-kms-key`, or `signing-gcp-kms-key` on the same agent.

```ini
verification-failure-behavior=warn
```

This setting determines the Buildkite agent's response when it receives a job without a proper signature, and also specifies how strictly the agent should enforce signature verification for incoming jobs. The agent will warn about missing or invalid signatures, but will still proceed to execute the job. If not explicitly specified, the default behavior is `block`, which prevents any job without a valid signature from running, ensuring a secure pipeline environment by default.

On instances that only verify jobs, add just:

```ini
verification-jwks-file=<path to verification keys>
```

### Step 4: Sign all steps

To sign steps configured in the Pipeline Settings page, you need to add static signatures to the YAML. To do this, run:

```sh
buildkite-agent tool sign \
  --graphql-token <token> \
  --signing-vault-transit-key ci/transit/keys/pipeline@1 \
  --organization-slug <org slug> \
  --pipeline-slug <pipeline slug> \
  --update
```

Replacing the following:

- `<token>` with a Buildkite GraphQL token that has the `write_pipelines` scope.
- `<org slug>` with the slug of the organization the pipeline is in.
- `<pipeline slug>` with the slug of the pipeline you want to sign.

### Rotating Vault Transit keys

1. Rotate the Transit key using Vault's key rotation endpoint. Existing uploaders keep working with the previous key version as long as Vault still permits it.
1. Generate the new version's public JWK, and add it to the existing verification key set alongside the old key, keeping entries unique by `kid`. Deploy this updated JWKS file to every verifying agent and restart them before continuing.
1. Update `signing-vault-transit-key` on your uploading agents to reference the new key version, restart them, and re-sign any static steps configured in the Pipeline Settings page. While both key versions remain in the verification set, you can roll back to the old version if needed.
1. Once nothing depends on the old signature anymore, accounting for queued or retried jobs and stored pipeline definitions, remove the old public key from the verification key set and restart verifying agents.

## Moving off weakened keys

In December 2026, the NSA published an [advisory](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF) that tells organizations to speed up their move to post-quantum cryptography. The advisory flags elliptic curves other than P-384 and P-521, and EdDSA, and sets a minimum RSA key size of 3072 bits. A [joint statement](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities) from the NSA and CISA says that recent advances affecting some cryptography in use don't present an immediate and widespread threat. Neither document names the affected algorithms, but 256-bit elliptic curves may have been weakened. As a precaution, we recommend moving the following pipeline signing keys to `ES512` (P-521) keys, or to `ES384` (P-384) keys in GCP KMS, which doesn't offer P-521:

- **EdDSA keys:** Self-managed `EdDSA` keys, which use the Ed25519 curve.
- **ES256 keys:** Keys that use the P-256 curve, which are AWS KMS `ECC_NIST_P256` keys, GCP KMS `EC_SIGN_P256_SHA256` keys, and HashiCorp Vault Transit `ecdsa-p256` keys.
- **Small RSA keys:** RSA keys smaller than 3072 bits. These include self-managed `PS512` keys generated by agent versions earlier than 4.18.0, and GCP KMS keys that use a 2048-bit RSA algorithm.

`ES384` and `ES512` keys, and RSA keys of 3072 bits or more, aren't flagged by the agent, and you don't need to replace them now.

Re-signing your pipelines with a new key doesn't protect your jobs on its own. A verifying agent accepts a job signed with any key that it trusts. While a weakened key is still in an agent's verification key set, that agent accepts signatures made with that key. A migration is complete once the weakened key is removed from every agent's verification key set and those agents have restarted. To move to a new self-managed key, follow [Rotating signing keys](#self-managed-key-creation-rotating-signing-keys).

### Warnings about weakened keys

From agent version 4.18.0, the agent logs a warning when it starts with a weakened key in its verification key set, when a pipeline is signed with a weakened key, and when you generate an `EdDSA` key with `buildkite-agent tool keygen`. These are warnings only. Jobs that passed verification before still pass, and the agent doesn't reject any keys.

The warning at agent start continues until the weakened key is removed from the agent's verification key set and the agent restarts, even after your pipelines are signed with a new key.

The warning from `buildkite-agent pipeline upload` appears in every job that uploads a pipeline signed with a weakened key. To turn it off while you plan a migration, use the [`--disable-warnings-for weakened-signing-key`](/docs/agent/cli/reference/pipeline#disable-warnings-for) option. This option doesn't turn off the warning at agent start.

### Migrating KMS keys

An agent configured with an AWS KMS or GCP KMS key trusts only that one key to verify jobs, so it can't trust the old and new keys at the same time. To move to a new KMS key:

1. Create a new key. In AWS KMS, use the `ECC_NIST_P521` key spec, which requires agent version 4.15.0 or later. In GCP KMS, use the `EC_SIGN_P384_SHA384` algorithm, which requires agent version 3.136.0 or later.
1. Grant your agents permissions on the new key, as described in Step 4 of the [AWS KMS](#aws-kms-managed-key-setup-step-4-assign-iam-permissions-to-your-agents) or [GCP KMS](#gcp-kms-managed-key-setup-step-4-assign-iam-permissions-to-your-agents) setup.
1. Update `signing-aws-kms-key` or `signing-gcp-kms-key` on your signing and verifying agents to the new key, and restart them. For GCP KMS, use the resource name of the new key's version.
1. Re-sign any static steps configured in the Pipeline Settings page using the new key, as described in Step 3 of the [AWS KMS](#aws-kms-managed-key-setup-step-3-sign-all-steps) or [GCP KMS](#gcp-kms-managed-key-setup-step-3-sign-all-steps) setup.

Until every agent has been updated, jobs signed with one key are rejected by agents configured with the other. To avoid failed jobs, switch keys during a maintenance window, or temporarily set `verification-failure-behavior=warn` on verifying agents while the rollout completes.

If the [Elastic CI Stack for AWS](/docs/agent/self-hosted/aws/elastic-ci-stack) created your old key, create the new key yourself, pass its ID or ARN in the stack's `PipelineSigningKMSKeyId` parameter, and set `PipelineSigningKMSKeySpec` to `none`.
