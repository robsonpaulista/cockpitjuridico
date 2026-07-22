import { describe, expect, it } from "vitest";
import { createHash } from "crypto";

describe("integration secrets helpers", () => {
  it("gera hash sha256 determinístico para webhook secret", () => {
    const secret = "whsec_test";
    const hash = createHash("sha256").update(secret).digest("hex");
    expect(hash).toHaveLength(64);
    expect(createHash("sha256").update(secret).digest("hex")).toBe(hash);
  });
});
