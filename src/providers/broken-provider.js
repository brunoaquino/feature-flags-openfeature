/**
 * Provider that is "up" enough to register, then fails every evaluation.
 * Used to prove the SDK returns the call-site default instead of taking
 * the checkout down with the flag store.
 */
export class BrokenFlagProvider {
  runsOn = "server";
  metadata = { name: "broken-flag-provider" };

  resolveBooleanEvaluation() {
    return this.#fail();
  }

  resolveStringEvaluation() {
    return this.#fail();
  }

  resolveNumberEvaluation() {
    return this.#fail();
  }

  resolveObjectEvaluation() {
    return this.#fail();
  }

  #fail() {
    throw new Error("flag store unreachable");
  }
}
