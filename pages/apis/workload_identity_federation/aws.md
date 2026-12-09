# Working with AWS

A workload running on AWS, such as an AWS Lambda function, an Amazon ECS task, or an Amazon EC2 instance, can use [workload identity federation](/docs/apis/workload-identity-federation) to exchange an IAM outbound OIDC token for a short-lived `bkwi_` Buildkite API access token, without storing a Buildkite API token in AWS Secrets Manager or environment variables.

## Enable AWS outbound identity federation

1. [Enable outbound identity federation](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_outbound_getting_started.html) in your AWS account.
1. Grant the workload's IAM role permission to call `sts:GetWebIdentityToken`.
1. Copy your AWS account's OIDC issuer URL from the account settings in the IAM console.

## Create the workload identity

Follow [Create a workload identity](/docs/apis/workload-identity-federation#create-a-workload-identity) and select **AWS** as the **Provider**, then fill in the trust policy:

- **OIDC issuer:** Your AWS account's issuer URL from the IAM console (for example, `https://abc123-def456.tokens.sts.global.api.aws`). Because every AWS account has its own issuer URL, the preset leaves this field blank.
- **OIDC subject:** The IAM role ARN that runs your workload, for example, `arn:aws:iam::123456789012:role/deploy` (replacing `<account-id>` and `<role-name>`).
- **Claims:** Leave `{}` empty. AWS places account, organization, and principal tag [claims](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_outbound_token_claims.html) inside a nested `https://sts.amazonaws.com/` object, which top-level **Claims** doesn't inspect.
- **Claim conditions** (optional): Check nested AWS STS claims in CEL, for example, `claims["https://sts.amazonaws.com/"].principal_tags.environment == "production"`.

Select the resources and scopes the workload needs in **Resource access** and **Scopes**, save the workload identity, and copy its **Client ID** and **OIDC audience** from the **Details** tab.

## Exchange the token from AWS

Request a signed OIDC token from a regional AWS STS endpoint with [`GetWebIdentityToken`](https://docs.aws.amazon.com/STS/latest/APIReference/API_GetWebIdentityToken.html), then exchange it at `https://buildkite.com/oauth/token`:

```bash
OIDC_TOKEN="$(aws sts get-web-identity-token \
  --region "$AWS_REGION" \
  --endpoint-url "https://sts.$AWS_REGION.amazonaws.com" \
  --audience "$BUILDKITE_AUDIENCE" \
  --signing-algorithm ES384 \
  --duration-seconds 300 \
  --query WebIdentityToken \
  --output text)"

BUILDKITE_API_TOKEN="$(curl -sSf https://buildkite.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$BUILDKITE_CLIENT_ID" \
  -d "client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer" \
  -d "client_assertion=$OIDC_TOKEN" | jq -r .access_token)"
```

Set `BUILDKITE_CLIENT_ID` and `BUILDKITE_AUDIENCE` from the workload identity's **Details** tab, and set `AWS_REGION` to your workload's AWS Region (`GetWebIdentityToken` requires a regional STS endpoint rather than the global STS endpoint). Buildkite accepts both AWS signing algorithms (`ES384` and `RS256`).

Keep two token rules in mind:

- **Single-use OIDC tokens:** Call `GetWebIdentityToken` again before each exchange or retry, because each AWS STS token includes a unique `jti` claim that the workload identity accepts only once.
- **Matching lifetime:** Because the `bkwi_` token expires no later than the OIDC token, set `--duration-seconds` to how long your workload needs API access, up to `3600` seconds (one hour), and cache the `bkwi_` token across API requests. Learn more in [Token lifetime, renewal, and rate limits](/docs/apis/workload-identity-federation#exchange-an-oidc-token-token-lifetime).
