---
description: Inspect the ping event that Buildkite Pipelines sends when webhook notification settings change.
---

# Ping events


## Events

<table>
<tbody>
  <tr>
    <th><code>ping</code></th>
    <td>Webhook notification settings have changed</td>
  </tr>
</tbody>
</table>

## Request body data

<table>
<tbody>
  <tr><th><code>service</code></th><td>The notification service that sent this webhook</td></tr>
  <tr><th><code>organization</code></th><td>The <a href="/docs/apis/rest-api/organizations">Organization</a> this notification belongs to</td></tr>
  <tr><th><code>sender</code></th><td>The user who created the webhook</td></tr>
</tbody>
</table>

Example request body:

```json
{
  "event": "ping",
  "service": {
    "id": "49801950-1df0-474f-bb56-ad6a930c5cb9",
    "provider": "webhook",
    "settings": {
      "url": "https://server.com/webhook"
    }
  },
  "organization": {
    "...": "..."
  },
  "sender": {
    "id": "8a7693f8-dbae-4783-9137-84090fce9045",
    "name": "Some Person"
  }
}
```
