import { describe, expect, it } from "vitest";
import { isPrereleaseChannel, parseVersionTag, toElectronUpdaterChannel } from "./version.js";

describe("parseVersionTag", () => {
  it("parses a stable tag", () => {
    expect(parseVersionTag("v1.4.2")).toEqual({
      tag: "v1.4.2",
      semver: "1.4.2",
      channel: "stable",
      major: 1,
      minor: 4,
      patch: 2,
    });
  });

  it("parses an alpha tag", () => {
    expect(parseVersionTag("v1.4.2-Alpha3")).toEqual({
      tag: "v1.4.2-Alpha3",
      semver: "1.4.2-alpha.3",
      channel: "alpha",
      major: 1,
      minor: 4,
      patch: 2,
      prereleaseNumber: 3,
    });
  });

  it("parses a beta tag case-insensitively", () => {
    expect(parseVersionTag("v2.0.0-beta1")).toMatchObject({
      semver: "2.0.0-beta.1",
      channel: "beta",
      prereleaseNumber: 1,
    });
  });

  it("accepts a tag without the leading v", () => {
    expect(parseVersionTag("1.0.0")).toMatchObject({ semver: "1.0.0", channel: "stable" });
  });

  it("rejects malformed tags", () => {
    expect(() => parseVersionTag("not-a-version")).toThrow();
    expect(() => parseVersionTag("v1.2")).toThrow();
    expect(() => parseVersionTag("v1.2.3-rc1")).toThrow();
  });
});

describe("isPrereleaseChannel", () => {
  it("flags alpha/beta as prerelease and stable as not", () => {
    expect(isPrereleaseChannel("stable")).toBe(false);
    expect(isPrereleaseChannel("alpha")).toBe(true);
    expect(isPrereleaseChannel("beta")).toBe(true);
  });
});

describe("toElectronUpdaterChannel", () => {
  it("maps stable to latest and passes through alpha/beta", () => {
    expect(toElectronUpdaterChannel("stable")).toBe("latest");
    expect(toElectronUpdaterChannel("alpha")).toBe("alpha");
    expect(toElectronUpdaterChannel("beta")).toBe("beta");
  });
});
