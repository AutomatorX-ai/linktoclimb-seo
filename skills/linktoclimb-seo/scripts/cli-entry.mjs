import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Node resolves an imported module's file URL, but argv[1] can still refer to
// the symlink used to launch it (for example, an installed agent skill).
// Compare real paths rather than treating different spellings as an import.
export function isCliEntry(moduleUrl) {
  const entry = process.argv[1];
  if (!entry) return false;
  const modulePath = fileURLToPath(moduleUrl);
  if (entry === modulePath) return true;
  try {
    return realpathSync(entry) === realpathSync(modulePath);
  } catch (error) {
    // Stdin or an imported module may have no actual entrypoint file.
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}
