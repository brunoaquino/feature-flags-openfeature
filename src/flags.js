import path from "node:path";
import { fileURLToPath } from "node:url";

/** Flag keys the checkout path is allowed to ask for. Nothing else. */
export const FLAGS = Object.freeze({
  EXPRESS_LANE: "checkout.express-lane",
  SURCHARGE_BPS: "checkout.surcharge-bps",
});

/**
 * Safe defaults live next to the call site, not in the provider.
 * Express lane off: keep the inventory hold.
 * Surcharge 0: do not invent a fee because the flag store is silent.
 */
export const SAFE_DEFAULTS = Object.freeze({
  [FLAGS.EXPRESS_LANE]: false,
  [FLAGS.SURCHARGE_BPS]: 0,
});

export function defaultFlagsPath() {
  return path.join(fileURLToPath(new URL("../flags/checkout.json", import.meta.url)));
}
