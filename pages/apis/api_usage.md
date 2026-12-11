# API usage

The **API Usage** page in Buildkite organization settings shows the last 30 days of [REST API](/docs/apis/rest-api) and [GraphQL API](/docs/apis/graphql-api) usage: who's calling them, what they're calling, how much they're using, and whether requests are being rejected by [rate limits](/docs/apis/rest-api/rate-limits). Usage data refreshes hourly, so the most recent hour may not appear yet. The page shows the timestamp of the latest available data. Use this page to find the heaviest API consumers, investigate a specific user or [API access token](/docs/apis/managing-api-tokens), or see why requests are being rate limited.

## Accessing API usage

Viewing the **API Usage** page requires Buildkite organization administrator privileges.

To open the page:

1. Select **Settings** in the global navigation to access the [**Organization Settings**](https://buildkite.com/organizations/~/settings) page.
1. Select **API Usage**.

## Choosing an API and time range

Use the **REST** and **GraphQL** toggle at the top of the page to switch between REST API and GraphQL API usage. Toggling clears any **Route** or **Operation**, **Traffic**, **IP address**, and **Rejected by** filters, but keeps other filters.

On initial load, the search defaults to the last 24 hours. If the selected API has no requests in the last 24 hours, the page shows the last 7 days. Select the time range control to choose a preset range, from the last hour to the last 30 days.

To look at a custom window, such as during an incident, select **Custom range**. Times use the selected display time zone. A custom range must start within the last 30 days and span at least five minutes for REST or 25 minutes for GraphQL (up to 30 days). [Zooming into a chart](#usage-over-time-zooming-into-a-time-range) also sets a custom range.

The time range control also lets you show times in **Local** (the browser's time zone) or **UTC**. This doesn't change the selected range or reload the page's data. The browser saves the time zone selection.

## Totals and rejections

The page shows the total **Requests** made to the selected API during the time range. For GraphQL, it also shows the total [**Complexity points used**](/docs/apis/graphql/graphql-resource-limits#complexity-calculation). If the range has no complexity data, the total shows **Not observed** instead of 0.

A banner below the totals shows how many requests were rejected across the organization during the time range, and what percentage of all requests they represent.

## Organization limit chart

The **Organization limit** chart compares the organization's usage against the organization rate limit's allowance over the selected time range. Each bar shows the busiest rate limit window in that period, and the strip below the bars shows requests rejected by the organization limit. Beside the chart:

- **Peak utilization** shows the highest percentage of the organization limit reached, and when. When available, the peak's timestamp links to a zoomed-in view of that period.
- **Rejected** shows the number of requests rejected by any rate limit, their percentage of all requests, and the limits that rejected the most requests. Select **View all** to jump to the [limits table](#limits).

<%= image "api-usage-overview.png", width: 1798/2, height: 1416/2, alt: "API Usage page for a custom time range, showing total REST requests, rejected requests, and the Organization limit chart with peak utilization and the limits that rejected requests" %>

Gaps in the chart indicate that no usage was recorded, not zero usage. For GraphQL, utilization can go above 100%, because a query's complexity points are charged after it runs.

## Usage over time

The **Usage over time** chart shows REST requests or GraphQL complexity points over the selected time range. Use the toggle above the chart to stack it by:

- **User**: the top callers, with everyone else grouped into **Other**.
- **Type**: **People**, **Machine users**, **Workloads** (OIDC and workload identity requests), and **Other** (requests without a user).
- **Status**: HTTP response status, such as **2xx Success** or **429 Rate limited**. For GraphQL, this view counts requests instead of complexity points.

Select a legend entry to show or hide that series. When stacked by user, select **View all** to see the full [usage table](#exploring-usage-by-user-token-route-and-ip-address).

### Zooming into a time range

Drag across bars in either chart to zoom into the selected range, or focus a chart and use the arrow keys and **Enter**. Zooming sets a custom time range and keeps the selected API, chart stacking, and filters. Zoomed ranges have the same minimum as custom ranges: five minutes for REST or 25 minutes for GraphQL.

## Filtering usage

Use the filter builder above the charts to narrow the page by user or token, route or operation, IP address, [MCP](/docs/apis/mcp-server) traffic, or rate limit rejections.

Filters apply to the totals, the **Usage over time** chart, the usage table, and the **Response errors** table. They persist when the time range, chart stacking, or table settings change. Rejected GraphQL requests don't use complexity points, so stack the chart by **Status** to see them.

> 📘 Organization limits aren't filtered
> The **Organization limit** chart, the rejected requests banner, and the **Limits** table always show the organization's total usage, regardless of filters.

If an IP address filter matches too many requests, the page asks for a shorter time range. When you filter by IP address, the **Usage over time** chart lists the IP addresses it's filtered to.

## Exploring usage by user, token, route, and IP address

The usage table breaks down usage by user, then by the API access tokens used. Each token row has two branches: **Source IPs**, the IP addresses that used the token, and **Routes** (**Operations** for GraphQL), the routes or operations it called. Select a row to expand it.

Each row shows its requests (or complexity points used) and its percentage of the page total. When grouped by user, a **User limit** column shows each user's rate limit. When requests were rejected, the **Rejected** column shows how many. Rows marked **MCP** contain only MCP traffic.

<%= image "api-usage-table.png", width: 1798/2, height: 1486/2, alt: "Usage by user table expanded from a user to one of their API access tokens and the source IP addresses that used it, with requests, user limits, and rejected requests for each row" %>

### Grouping, searching, and sorting

Use **Group by** to start the table from **User**, **Token**, **Route** (**Operation** for GraphQL), or **Source IP**. Grouping by source IP lists the IP addresses requests came from, and each IP address expands to the tokens used from it. If source IP usage exceeds the query limit, filter by an exact IP address or choose a shorter time range. Use search to find users, tokens, routes, or operations by name or UUID, including those in collapsed rows. Short-lived tokens, such as OAuth, token exchange, workload identity, and portal tokens, aren't matched by name, so search for the user, workload identity, or portal they belong to instead. When grouped by user, token, route, or operation, search for a full IPv4 or IPv6 address to narrow the table and its expanded rows to requests from that address. When grouped by source IP, search matches any address that contains the search text, as long as it includes a `.` or `:`, such as `203.0.113.` or `2001:db8:`. Select a column header to sort. Grouping, searching, and sorting only change the table, not the charts or totals.

### Showing more rows

The table shows the top 10 rows and groups the rest into **Other**. Select **Show more** to see the rest.

### Unidentified callers

When a request cannot be matched to a known user, token, route, or operation, the table shows a generic label, such as **Unknown user** or **Unknown token**. OIDC requests that aren't tied to a user are labeled **OIDC workload**, tokens issued by the Buildkite MCP server are labeled **Buildkite MCP server**, and GraphQL requests rejected before running are labeled **Rejected before running**. [Workload identities](/docs/apis/workload-identity-federation) and portals appear under their own names.

## Response errors

The **Response errors** table lists the HTTP errors the API returned during the time range, such as **401/403 Auth error**, **404 Not found**, **429 Rate limited**, and **5xx Server error**. For each error, the table shows the number of responses, their percentage of all requests, and the first and last time the error occurred. Select an error to see which users, tokens, and routes or operations received it.

> 📘 429 responses and limit rejections
> **429 Rate limited** counts HTTP responses. To see how many requests each rate limit rejected, check the [limits table](#limits).

## Limits

The **Limits** table lists the rate limits Buildkite checked against the organization's requests during the time range, except the [remote MCP server's limit](/docs/apis/mcp-server/remote/rate-limits). For each limit, the table shows:

- **Value**: the allowance and time window, such as 200 requests per minute.
- **Rejected requests**: how many requests the limit rejected.
- **Peak usage**: the highest percentage of the allowance reached.

For organization and endpoint limits that rejected requests, **Value** shows the allowance when the limit rejected requests, and **Peak usage** shows the peak at that time, marked **At rejection**. If the allowance changed later in the time range, **Value** also shows the new allowance. For per-user limits, **Peak usage** shows the busiest user's percentage of their own allowance. Limits marked **Not enforced** track usage but don't reject requests.

For details about each limit, see [REST API rate limits](/docs/apis/rest-api/rate-limits) and [GraphQL resource limits](/docs/apis/graphql/graphql-resource-limits).

## No data or errors

If the selected API had no requests during the time range, try a longer time range.

If usage data fails to load, the page shows an error with a **Try again** button. This doesn't mean there were no requests.

If a custom range is invalid or starts more than 30 days ago, the page shows an error below the custom range fields. If expanding or loading more rows fails after the page has been open for a while, reload the page.
