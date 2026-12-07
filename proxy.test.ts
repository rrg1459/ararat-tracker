import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import { config } from "./proxy";

describe("proxy matcher", () => {
  it("allows public access only to the manual PDF, while protecting other PDF files", () => {
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: "/user-manual.pdf" })).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: "/user-manual.pdf?source=share" })).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: "/other.pdf" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: "/private/user-manual.pdf" })).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: "/admin" })).toBe(true);
  });
});
