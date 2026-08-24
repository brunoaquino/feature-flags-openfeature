import { FLAGS, SAFE_DEFAULTS } from "./flags.js";
import { toEvaluationContext } from "./context.js";

/**
 * Checkout quote. The flagged fork is here: express lane skips the
 * inventory hold. Targeting and defaults are not. Those belong to
 * OpenFeature so this file never imports a provider.
 *
 * @param {import('@openfeature/server-sdk').Client} client
 */
export async function quoteCheckout(client, input = {}) {
  const items = normalizeItems(input.items);
  if (!items.ok) {
    return items;
  }

  const context = toEvaluationContext(input);
  const express = await client.getBooleanDetails(
    FLAGS.EXPRESS_LANE,
    SAFE_DEFAULTS[FLAGS.EXPRESS_LANE],
    context,
  );
  const surcharge = await client.getNumberDetails(
    FLAGS.SURCHARGE_BPS,
    SAFE_DEFAULTS[FLAGS.SURCHARGE_BPS],
    context,
  );

  const subtotalCents = items.value.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
  const bps = Number.isFinite(surcharge.value) ? surcharge.value : SAFE_DEFAULTS[FLAGS.SURCHARGE_BPS];
  const surchargeCents = Math.round((subtotalCents * bps) / 10_000);

  return {
    ok: true,
    status: 200,
    body: {
      path: express.value ? "express" : "classic",
      currency: "BRL",
      subtotalCents,
      surchargeCents,
      totalCents: subtotalCents + surchargeCents,
      inventoryHold: express.value
        ? null
        : { status: "reserved", skus: items.value.map((item) => item.sku) },
      evaluation: {
        [FLAGS.EXPRESS_LANE]: compactDetails(express),
        [FLAGS.SURCHARGE_BPS]: compactDetails(surcharge),
      },
    },
  };
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, status: 400, body: { error: "EMPTY_CART" } };
  }

  const value = [];
  for (const raw of items) {
    if (!raw || typeof raw.sku !== "string" || raw.sku.trim() === "") {
      return { ok: false, status: 400, body: { error: "INVALID_ITEM" } };
    }
    if (!Number.isInteger(raw.unitCents) || raw.unitCents < 0) {
      return { ok: false, status: 400, body: { error: "INVALID_ITEM" } };
    }
    if (!Number.isInteger(raw.qty) || raw.qty < 1) {
      return { ok: false, status: 400, body: { error: "INVALID_ITEM" } };
    }
    value.push({ sku: raw.sku.trim(), unitCents: raw.unitCents, qty: raw.qty });
  }
  return { ok: true, value };
}

function compactDetails(details) {
  const compact = {
    value: details.value,
    reason: details.reason,
  };
  if (details.variant) {
    compact.variant = details.variant;
  }
  if (details.errorCode) {
    compact.errorCode = details.errorCode;
  }
  return compact;
}
