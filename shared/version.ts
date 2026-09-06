// Parses Lumicidate's release tag format so the same rule drives CI packaging and the
// in-app update system. Tags look like: v1.4.2 (stable), v1.4.2-Alpha3, v1.4.2-Beta1.

export type UpdateChannel = "stable" | "alpha" | "beta";

export interface ParsedVersionTag {
  /** The tag as given, e.g. "v1.4.2-Alpha3". */
  tag: string;
  /** Normalized semver usable by npm/electron-builder, e.g. "1.4.2-alpha.3". */
  semver: string;
  channel: UpdateChannel;
  major: number;
  minor: number;
  patch: number;
  /** Build number within the prerelease channel, e.g. 3 for "Alpha3". Absent for stable. */
  prereleaseNumber?: number;
}

const TAG_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)(?:-(Alpha|Beta)(\d+))?$/i;

export function parseVersionTag(tag: string): ParsedVersionTag {
  const match = TAG_PATTERN.exec(tag.trim());
  if (!match) {
    throw new Error(
      `Invalid version tag "${tag}". Expected vX.X.X, vX.X.X-AlphaN, or vX.X.X-BetaN.`
    );
  }

  const [, majorStr, minorStr, patchStr, rawChannel, prereleaseStr] = match;
  const major = Number(majorStr);
  const minor = Number(minorStr);
  const patch = Number(patchStr);

  if (!rawChannel) {
    return { tag, semver: `${major}.${minor}.${patch}`, channel: "stable", major, minor, patch };
  }

  const channel = rawChannel.toLowerCase() as "alpha" | "beta";
  const prereleaseNumber = Number(prereleaseStr);

  return {
    tag,
    semver: `${major}.${minor}.${patch}-${channel}.${prereleaseNumber}`,
    channel,
    major,
    minor,
    patch,
    prereleaseNumber,
  };
}

export function isPrereleaseChannel(channel: UpdateChannel): boolean {
  return channel !== "stable";
}

/** The channel identifier electron-updater expects; it calls the stable channel "latest". */
export function toElectronUpdaterChannel(channel: UpdateChannel): string {
  return channel === "stable" ? "latest" : channel;
}
