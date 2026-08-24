import { readFileSync } from "node:fs";
import { ErrorCode, StandardResolutionReasons } from "@openfeature/server-sdk";

/**
 * Cheap OpenFeature provider: a JSON file and a handful of targeting rules.
 * This is not a flag SaaS. Swap it at the composition root.
 */
export class FileFlagProvider {
  runsOn = "server";
  metadata = { name: "file-flag-provider" };

  /**
   * @param {Record<string, object>} flags
   */
  constructor(flags) {
    this.flags = flags;
  }

  static fromFile(filePath) {
    const raw = readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("flags file must be a JSON object of flag keys");
    }
    return new FileFlagProvider(parsed);
  }

  static fromObject(flags) {
    return new FileFlagProvider(flags);
  }

  resolveBooleanEvaluation(flagKey, defaultValue, context) {
    return this.#resolve(flagKey, defaultValue, context, "boolean");
  }

  resolveStringEvaluation(flagKey, defaultValue, context) {
    return this.#resolve(flagKey, defaultValue, context, "string");
  }

  resolveNumberEvaluation(flagKey, defaultValue, context) {
    return this.#resolve(flagKey, defaultValue, context, "number");
  }

  resolveObjectEvaluation(flagKey, defaultValue, context) {
    return this.#resolve(flagKey, defaultValue, context, "object");
  }

  #resolve(flagKey, defaultValue, context, expectedType) {
    const flag = this.flags[flagKey];
    if (!flag) {
      return {
        value: defaultValue,
        reason: StandardResolutionReasons.ERROR,
        errorCode: ErrorCode.FLAG_NOT_FOUND,
        errorMessage: `unknown flag: ${flagKey}`,
      };
    }

    if (flag.type && flag.type !== expectedType) {
      return {
        value: defaultValue,
        reason: StandardResolutionReasons.ERROR,
        errorCode: ErrorCode.TYPE_MISMATCH,
        errorMessage: `flag ${flagKey} is ${flag.type}, asked for ${expectedType}`,
      };
    }

    if (flag.disabled) {
      return variantDetails(flag, flag.defaultVariant, StandardResolutionReasons.DISABLED, defaultValue);
    }

    const matched = firstMatchingRule(flag.rules ?? [], context);
    if (matched) {
      return variantDetails(flag, matched.variant, StandardResolutionReasons.TARGETING_MATCH, defaultValue);
    }

    return variantDetails(flag, flag.defaultVariant, StandardResolutionReasons.DEFAULT, defaultValue);
  }
}

function firstMatchingRule(rules, context) {
  for (const rule of rules) {
    if (ruleMatches(rule, context)) {
      return rule;
    }
  }
  return undefined;
}

function ruleMatches(rule, context) {
  const actual = context?.[rule.attribute];
  if (actual === undefined || actual === null) {
    return false;
  }
  const text = String(actual);
  const values = Array.isArray(rule.values) ? rule.values.map(String) : [];

  switch (rule.op) {
    case "in":
      return values.includes(text);
    case "eq":
      return values.length === 1 ? text === values[0] : values.includes(text);
    case "endsWith":
      return values.some((suffix) => text.endsWith(suffix));
    default: {
      const exhaustive = rule.op;
      throw new Error(`unsupported targeting op: ${exhaustive}`);
    }
  }
}

function variantDetails(flag, variantName, reason, fallback) {
  if (!variantName || !flag.variants || !(variantName in flag.variants)) {
    return {
      value: fallback,
      reason: StandardResolutionReasons.ERROR,
      errorCode: ErrorCode.GENERAL,
      errorMessage: `variant ${String(variantName)} is not defined`,
    };
  }
  return {
    value: flag.variants[variantName],
    variant: variantName,
    reason,
  };
}
