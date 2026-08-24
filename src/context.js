/**
 * Build an OpenFeature evaluation context from the request.
 * Only targeting attributes. No tokens, no secrets, no raw headers.
 */
export function toEvaluationContext(input = {}) {
  const targetingKey =
    typeof input.targetingKey === "string" && input.targetingKey.trim()
      ? input.targetingKey.trim()
      : "anonymous";
  const email = typeof input.email === "string" ? input.email.trim() : undefined;
  const tenant = typeof input.tenant === "string" ? input.tenant.trim() : undefined;

  const context = { targetingKey };
  if (email) {
    context.email = email;
  }
  if (tenant) {
    context.tenant = tenant;
  }
  return context;
}
