/**
 * Checks a rules bundle before it ships or is published remotely.
 *   npm run validate-rules                 # data/rules/v1.json
 *   npm run validate-rules -- path/to.json
 * Fails on structural or reference errors; warns on entries not verified in 90 days.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { findStaleEntries, validateBundle } from "../src/features/routing/validate";

const file = resolve(process.argv[2] ?? "data/rules/v1.json");
const result = validateBundle(JSON.parse(readFileSync(file, "utf8")));

if (!result.ok) {
  console.error(`✖ ${file} has ${result.errors.length} error(s):`);
  for (const error of result.errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

const { bundle } = result;
console.log(
  `✔ ${file} is valid (version ${bundle.version}: ${bundle.jurisdictions.length} places, ` +
    `${bundle.channels.length} channels, ${bundle.routingRules.length} routing rules, ` +
    `${bundle.deadlineRules.length} deadline rules, ${bundle.legalAid?.length ?? 0} legal aid)`,
);

const stale = findStaleEntries(bundle, new Date());
if (stale.length > 0) {
  console.warn(`⚠ ${stale.length} entr${stale.length === 1 ? "y" : "ies"} not verified in the last 90 days:`);
  for (const entry of stale) {
    console.warn(`  - ${entry}`);
  }
}
const unverified = bundle.channels.filter((c) => !c.verified).map((c) => c.id);
if (unverified.length > 0) {
  console.warn(`⚠ Unverified channels (shown with "We haven't confirmed this yet"): ${unverified.join(", ")}`);
}
