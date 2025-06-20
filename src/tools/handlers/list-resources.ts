import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { listResourcesSchema } from "../../utils/schemas.js";

export async function listResources(_args: v.InferOutput<typeof listResourcesSchema>) {
  const tools = new ToolImplementations();

  try {
    return await tools.listResources();
  } catch (error) {
    throw new Error(
      `Failed to list resources: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}