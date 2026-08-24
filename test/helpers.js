import { randomUUID } from "node:crypto";
import { InMemoryProvider, OpenFeature } from "@openfeature/server-sdk";
import { FLAGS } from "../src/flags.js";

export const CART = Object.freeze({
  items: [{ sku: "sku-notebook", unitCents: 4990, qty: 2 }],
});

export function cart(overrides = {}) {
  return { ...CART, ...overrides };
}

/**
 * Isolate OpenFeature's singleton per test. Checkout receives a client;
 * it never sets a provider.
 */
export async function withClient(provider, fn) {
  const domain = `t-${randomUUID()}`;
  await OpenFeature.setProviderAndWait(domain, provider);
  try {
    return await fn(OpenFeature.getClient(domain));
  } finally {
    await OpenFeature.clearProviders();
  }
}

export function inMemoryCheckoutFlags({
  expressDefault = "off",
  betaKeys = ["user-beta-1", "user-beta-2"],
  betaDomains = ["beta.elvoro.example"],
  surchargeVariant = "none",
} = {}) {
  return new InMemoryProvider({
    [FLAGS.EXPRESS_LANE]: {
      variants: { on: true, off: false },
      disabled: false,
      defaultVariant: expressDefault,
      contextEvaluator: (context) => {
        if (betaKeys.includes(context.targetingKey)) {
          return "on";
        }
        const email = String(context.email ?? "");
        if (betaDomains.some((domain) => email.endsWith(`@${domain}`))) {
          return "on";
        }
        return expressDefault;
      },
    },
    [FLAGS.SURCHARGE_BPS]: {
      variants: { none: 0, surge: 150 },
      disabled: false,
      defaultVariant: surchargeVariant,
    },
  });
}
