import type { NotionSettings, Routine } from "../../shared/types.js";

/**
 * Read-only Notion client. Lumicidate never writes back to Notion — the app itself is the
 * primary editor for routines going forward. This stub shapes the contract the real
 * integration (Notion MCP / REST API) will fill in: given API credentials, return routine
 * templates found in the configured database.
 */
export async function fetchRoutineTemplatesFromNotion(
  settings: NotionSettings
): Promise<Routine[]> {
  if (!settings.apiKey || !settings.databaseId) {
    return [];
  }

  // TODO: call the real Notion API / Notion MCP read-only endpoint and map database rows
  // to Routine objects. Left unimplemented pending API credentials.
  return [];
}
