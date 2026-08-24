# ADR 0001 — Flags behind the OpenFeature SDK

- Status: accepted
- Date: 2026-08-24
- Author: Bruno Carvalho de Aquino

## Context

A checkout path needed a kill switch after a bad release: skip the
inventory hold for a beta cohort, or turn a surcharge off, without a
heroic hotfix deploy. The first instinct on a platform team is either
`if (email.endsWith("@beta"))` in the handler, or a new SaaS with a
console, SDKs, and a bill.

The first option cements targeting in the product code. The second
option cements a vendor in every call site. Both make the next
migration a rewrite.

## Decision

1. **Call sites speak OpenFeature.** `checkout.js` evaluates
   `checkout.express-lane` and `checkout.surcharge-bps` through a
   client. It does not import a file, a REST client, or a vendor SDK.
2. **The provider is a composition-root concern.** This lab registers a
   JSON file provider. A LaunchDarkly / Unleash / Flagsmith provider
   replaces that one line. The quote function does not change.
3. **Defaults are fail-open to the last known-safe behaviour.** Express
   lane defaults to off (keep the hold). Surcharge defaults to 0 (do
   not invent a fee). A dead provider returns HTTP 200 on the classic
   path, not 503.
4. **Targeting is data.** Allow-listed `targetingKey` and email domain
   live in the flag document. The handler only builds evaluation
   context.

## Consequences

- Changing who sees express lane is a file (or vendor console) edit,
  not a pull request in the quote function.
- The safe default is a product decision. Defaulting the new path on
  would make an outage of the flag store an outage of checkout.
- This repository is not a flag control plane. Percentage rollouts,
  experiments, and audit UIs belong to a provider you can plug in
  later — they do not belong in `checkout.js`.
