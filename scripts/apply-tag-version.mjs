#!/usr/bin/env node
// Converts a release tag (vX.X.X, vX.X.X-AlphaN, vX.X.X-BetaN) into the npm/electron-builder
// semver electron-builder needs to pick the right update channel, and writes it into
// package.json before packaging. Mirrors the parsing rules in shared/version.ts — keep both
// in sync if the tag format ever changes.
import { readFileSync, writeFileSync } from "node:fs";

const tag = process.argv[2];
if (!tag) {
  console.error("Usage: node scripts/apply-tag-version.mjs <tag>");
  process.exit(1);
}

const TAG_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)(?:-(Alpha|Beta)(\d+))?$/i;
const match = TAG_PATTERN.exec(tag.trim());
if (!match) {
  console.error(`Invalid tag "${tag}". Expected vX.X.X, vX.X.X-AlphaN, or vX.X.X-BetaN.`);
  process.exit(1);
}

const [, major, minor, patch, rawChannel, prereleaseNumber] = match;
const version = rawChannel
  ? `${major}.${minor}.${patch}-${rawChannel.toLowerCase()}.${prereleaseNumber}`
  : `${major}.${minor}.${patch}`;

const pkgPath = new URL("../package.json", import.meta.url);
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
pkg.version = version;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

console.log(`Set package.json version to "${version}" from tag "${tag}".`);
