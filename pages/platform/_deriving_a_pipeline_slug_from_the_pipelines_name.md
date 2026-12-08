Pipeline slugs are derived from the pipeline name you provide when the pipeline is created (unless you use the optional `slug` parameter to specify a custom slug). Renaming a pipeline derives a new slug from the new name, which replaces any custom slug unless you also provide a `slug` value.

To derive a slug from a pipeline name, Buildkite Pipelines:

1. Converts each forward slash (`/`) to a hyphen (`-`).
1. Converts these characters to words:
    * `&` to `and`
    * `@` to `at`
    * `#` to `number`
    * `%` to `percent`
    * `+` to `plus`
    * `*` to `star`
    * `=` to `equals`
    * `\` to `slash`
    * `$` to `dollars`, but only when the `$` and any amount after it are bounded by spaces or the start or end of the name. For example, `Deploy $ app` becomes `deploy-dollars-app`, and `Deploy $5 app` becomes `deploy-5-dollars-app`. An amount with cents becomes dollars and cents, so `Deploy $5.25 app` becomes `deploy-5-dollars-25-cents-app`. A `$` that isn't bounded this way stays in the slug. For example, `Deploy $5-app` derives `deploy-$5-app`, which is invalid.
    * `.` to `dot` when the period is between two characters that aren't spaces. For example, `frontend.web` becomes `frontend-dot-web`. Three or more consecutive periods become `dot-dot-dot`. Periods in abbreviations of single letters, such as `U.S.`, are removed.

    Repeated characters convert one at a time. For example, `%%` becomes `percent-percent`.

1. Removes an apostrophe that follows a letter. For example, `it's` becomes `its`.
1. Converts accented and other non-Latin characters to their closest ASCII equivalents. For example, `Résumé` becomes `resume`. Characters without an ASCII equivalent, such as most emoji, become hyphens. For example, `a🦄b` becomes `a-b`. Some symbols, such as `♥` and `✅`, convert to nothing and are removed, so `a♥b` becomes `ab`.
1. Converts all spaces and remaining punctuation characters, such as `!`, `,`, `:`, `_`, `(`, `)`, `[`, `]`, `|`, and `~`, to hyphens. A comma between two digits is removed instead, so `Build 1,000` becomes `build-1000`.
1. Collapses consecutive hyphens into a single hyphen, and removes hyphens from the start and end of the slug.
1. Converts all uppercase characters to lowercase.

Pipeline name | Slug
------------- | ----
`Hello there friend` | `hello-there-friend`
<code>Hello&nbsp;&nbsp;&nbsp;&nbsp;There Friend</code> | `hello-there-friend`
`team/frontend/web` | `team-frontend-web`
`Q&A bot` | `q-and-a-bot`
`100% coverage` | `100-percent-coverage`
`my_service (staging)` | `my-service-staging`
`Résumé builder` | `resume-builder`
{: class="two-column"}

If another pipeline in the Buildkite organization, including an archived pipeline, already uses the derived slug, Buildkite Pipelines appends `-1` to the slug. If that slug is also in use, Buildkite Pipelines tries `-2`, `-3`, and so on, until the slug is unique. For example, if a pipeline named `Hello there friend` exists, a new pipeline named `Hello there friend!` receives the slug `hello-there-friend-1`.

The maximum permitted length for a pipeline slug is 100 characters. Slugs are not truncated.

A slug, whether derived or custom, must match the following regular expression:

```ruby
/\A[a-zA-Z0-9]+[a-zA-Z0-9\-]*\z/
```

Pipeline creation fails, and the error appears on the pipeline's name, when the derived slug:

- Contains characters that the derivation rules don't convert, such as a `$` that's part of a word (`Deploy$app`) or a repeated `$` (`$$`).
- Is empty, because the pipeline name contains only punctuation characters.
- Is longer than 100 characters.
- Is one of the following slugs, which are reserved by Buildkite: `suites`, `test-engine`, `test-suites`, or `tests`.
