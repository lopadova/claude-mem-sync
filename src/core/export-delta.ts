import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { dedupKey } from "./merger";
import type { Observation } from "../types/observation";

export type ExportMode = "snapshot" | "delta";

function keysOf(file: string): Set<string> {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf-8"));
    return new Set((parsed.observations as Observation[]).map(dedupKey));
  } catch {
    return new Set(); // missing/unreadable => nothing known (self-heal: re-export)
  }
}

/** Newest contribution file in `devDir` (filenames are sortable timestamps), if any. */
function newestFile(devDir: string): string | undefined {
  if (!existsSync(devDir)) return undefined;
  const last = readdirSync(devDir).filter((f) => f.endsWith(".json")).sort().at(-1);
  return last ? join(devDir, last) : undefined;
}

/**
 * Observations not in the newest contribution file of `devDir` nor in the merged file.
 * Merged is included so CI purging the last contribution file never causes a full re-export.
 */
export function newSinceLastExport(
  devDir: string,
  mergedFile: string,
  observations: Observation[],
): Observation[] {
  const last = newestFile(devDir);
  const known = new Set([
    ...(last ? keysOf(last) : []),
    ...(existsSync(mergedFile) ? keysOf(mergedFile) : []),
  ]);
  return observations.filter((o) => !known.has(dedupKey(o)));
}

/** True when `observations` has exactly the keys of the dev's newest contribution file. */
function sameAsNewest(devDir: string, observations: Observation[]): boolean {
  const last = newestFile(devDir);
  if (!last) return false;
  const previous = keysOf(last);
  const current = new Set(observations.map(dedupKey));
  if (previous.size !== current.size) return false;
  for (const k of current) if (!previous.has(k)) return false;
  return true;
}

/**
 * Pick what to write for one project. An empty result means "skip: no file, no commit".
 *
 * - `snapshot` (default): the full filtered set, as before, so every dev keeps re-exporting
 *   what they hold and passive eviction can measure diffusion across devs. Skipped only when
 *   identical to the dev's newest contribution file.
 * - `delta`: only observations in neither the newest contribution file nor
 *   `merged/<project>/latest.json`. Smallest files, but diffusion stops growing once an
 *   observation is merged.
 */
export function selectForExport(
  mode: ExportMode,
  devDir: string,
  mergedFile: string,
  observations: Observation[],
): Observation[] {
  if (mode === "delta") return newSinceLastExport(devDir, mergedFile, observations);
  return sameAsNewest(devDir, observations) ? [] : observations;
}
