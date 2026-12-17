# example-schedules

Small W7S backend that declares a cron schedule and stores each delivered tick in per-app KV.

## Public endpoints

```text
GET https://w7s-io.w7s.cloud/example-schedules/
GET https://w7s-io.w7s.cloud/example-schedules/health
GET https://w7s-io.w7s.cloud/example-schedules/last
```

W7S dispatches the schedule to this internal backend route:

```text
POST /_w7s/schedules/tick
```

The consumer stores the latest scheduled payload and W7S schedule headers in the `STATE` KV binding, so `/last` can verify delivery without reading Cloudflare logs.

## Manifest

```json
{
  "bindings": {
    "kv": ["STATE"]
  },
  "schedules": [
    {
      "cron": "* * * * *",
      "path": "/_w7s/schedules/tick"
    }
  ]
}
```

## Deploy

This repo deploys on every push with:

```yaml
- uses: w7s-io/w7s-deploy@v1
  with:
    token: ${{ github.token }}
```

The workflow smoke test deploys the app and polls `/last` until a fresh scheduled tick arrives.
