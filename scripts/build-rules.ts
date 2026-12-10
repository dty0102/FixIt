/**
 * Builds the rules file to host for remote updates (EXPO_PUBLIC_RULES_URL).
 *   npm run build-rules                       # data/rules/v1.json -> dist/rules/v1.json
 *   npm run build-rules -- --live <url>       # also check it is newer than what is live now
 * Refuses an invalid bundle, and one that isn't newer than the live one (apps would ignore it).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { compareVersions, findStaleEntries, validateBundle } from "../src/features/routing/validate";

async function main() {
  const args = process.argv.slice(2);
  const liveIndex = args.indexOf("--live");
  const liveUrl = liveIndex >= 0 ? args[liveIndex + 1] : undefined;
  const source = resolve("data/rules/v1.json");
  const target = resolve("dist/rules/v1.json");

  const result = validateBundle(JSON.parse(readFileSync(source, "utf8")));
  if (!result.ok) {
    console.error(`✖ ${source} is invalid; run npm run validate-rules for details.`);
    process.exit(1);
  }
  const { bundle } = result;

  if (liveUrl) {
    const response = await fetch(liveUrl);
    if (response.ok) {
      const live = validateBundle(await response.json());
      if (live.ok && compareVersions(bundle.version, live.bundle.version) <= 0) {
        console.error(
          `✖ Version ${bundle.version} is not newer than the live ${live.bundle.version}. Bump "version" in ${source}.`,
        );
        process.exit(1);
      }
      console.log(live.ok ? `Live version: ${live.bundle.version}` : "Live file is invalid; it will be replaced.");
    } else {
      console.log(`No live file yet (HTTP ${response.status}).`);
    }
  }

  const stale = findStaleEntries(bundle, new Date());
  if (stale.length > 0) {
    console.warn(`⚠ ${stale.length} entries not verified in the last 90 days; consider checking them first.`);
  }

  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(bundle));
  console.log(`✔ Wrote ${target} (version ${bundle.version}). Upload it to the URL in EXPO_PUBLIC_RULES_URL.`);
}

void main();
