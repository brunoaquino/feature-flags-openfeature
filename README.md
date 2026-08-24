# feature-flags-openfeature

A flag that avoids the emergency deploy. Wired into a real request path,
not into a slide about LaunchDarkly.

This repository puts the **OpenFeature** client on `POST /v1/checkout`.
Targeting lives in a JSON file. The safe default lives next to the call
site. The provider is replaceable. There is no flag SaaS here — that is
the point.

Author: **Bruno Carvalho de Aquino** — Solutions Architect & Head of Architecture.

## Problem

A pricing or fulfilment change goes wrong on a Friday. Two bad defaults:

1. **Heroic release.** Revert in git, wait for CI, hope the pipeline is
   not the incident. Behaviour and deploy stay glued together.
2. **`if` in the handler.** `if (user.email.endsWith("@beta"))` ships
   once, then targeting rules rot in product code. Swapping Unleash for
   a file — or the other way around — is a rewrite of every call site.

The missing shape is boring: an SDK that always takes a default, a
provider you can throw away, and a request path that still answers when
the flag store is silent.

## Constraints

- Node 20. One runtime dependency: `@openfeature/server-sdk`.
- File provider for the process. Official in-memory provider in tests.
- At least one flagged fork: express lane skips the inventory hold.
- Targeting by `targetingKey` allow-list and email domain.
- Default-safe: provider throw → classic path, surcharge `0`, HTTP 200.
- No invented SaaS, no vendor API key, no metric invented for a case.
- CI runs targeting and fallback tests on every push.

## Shape

```text
        POST /v1/checkout
                 |
                 v
              quote()
                 |
                 |  client.getBooleanDetails('checkout.express-lane', false, ctx)
                 |  client.getNumberDetails('checkout.surcharge-bps', 0, ctx)
                 v
            OpenFeature
                 |
                 v
        FileFlagProvider     (swap here)
           flags/*.json
```

```mermaid
flowchart LR
  Client -->|POST /v1/checkout| Quote
  Quote -->|evaluation API| SDK[OpenFeature client]
  SDK --> Provider
  Provider -->|JSON + rules| File[flags/checkout.json]
  Quote -->|classic or express| Client
```

| Path | Role |
|---|---|
| `src/checkout.js` | The flagged fork. No provider import |
| `src/flags.js` | Keys and **safe** defaults |
| `src/context.js` | `targetingKey` / email / tenant only |
| `src/providers/file-provider.js` | Cheap provider. Targeting as data |
| `src/providers/broken-provider.js` | Proves the fallback |
| `src/server.js` | `POST /v1/checkout` |
| [`docs/adr/0001-flags-behind-the-sdk.md`](docs/adr/0001-flags-behind-the-sdk.md) | Why the SDK, why fail-open |

## Why the SDK

| Temptation | What it costs |
|---|---|
| `if (email.endsWith…)` in `quote()` | Targeting is now a code review |
| Vendor SDK in the handler | The next provider is a rewrite |
| HTTP 503 when flags are down | You turned a config store into a hard dependency |
| Default the *new* path on | A flag outage *is* the incident |

OpenFeature is the port. The file is an adapter. LaunchDarkly, Unleash,
or Flagsmith are other adapters. Checkout does not know which one ran.

## HTTP

```
GET  /health
POST /v1/checkout
```

```json
{
  "targetingKey": "user-beta-1",
  "email": "ana@beta.elvoro.example",
  "items": [{ "sku": "sku-notebook", "unitCents": 4990, "qty": 2 }]
}
```

| `path` | Meaning |
|---|---|
| `classic` | Inventory hold. Default. Safe when the store is down |
| `express` | No hold. Only a targeting match turns this on |

The response includes `evaluation` (`value`, `reason`, `variant`,
`errorCode`) so a reviewer can see `TARGETING_MATCH` vs `ERROR` without
a vendor console.

Flip the flag without a release: edit `flags/checkout.json` (remove the
beta key, or set `defaultVariant` / `disabled`) and restart. In a real
provider that is a console click. The quote function does not change.

## Run

```bash
npm install
npm test
npm start
```

```bash
curl -sS http://127.0.0.1:3000/v1/checkout \
  -H 'content-type: application/json' \
  -d '{"targetingKey":"user-retail","items":[{"sku":"sku-notebook","unitCents":4990,"qty":2}]}'
```

Targeted express lane:

```bash
curl -sS http://127.0.0.1:3000/v1/checkout \
  -H 'content-type: application/json' \
  -d '{"targetingKey":"user-beta-1","items":[{"sku":"sku-notebook","unitCents":4990,"qty":2}]}'
```

## What this repository is not

- **Not a flag SaaS.** No console, no multi-tenant control plane, no
  experiment stats. Those are products. This is the call-site contract.
- **Not LaunchDarkly / Unleash / Flagsmith.** The file provider is
  deliberately cheap so the SDK boundary is the thing you read.
- **Not a percentage-rollout engine.** Allow-list and domain matching
  are enough to prove targeting. Split traffic is a provider feature.
- **Not a claim of production incident reduction.** There is no
  production series in this repository.

## What I would not do

- Invent a flag company to look senior. Wire the SDK you already have.
- Default a new checkout path to `true`. An outage of the store must
  look like last week's behaviour.
- Put `endsWith("@beta")` in the quote function "just for now".
- Fail the request because the provider threw. Flags advise. Checkout
  still sells.
- Check a vendor SDK key into git so the demo "looks real".

## License

Apache License 2.0. See [LICENSE](LICENSE).
