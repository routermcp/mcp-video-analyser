import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { deleteResourceSchema } from "../../utils/schemas.js";

export async function deleteResource(args: v.InferOutput<typeof deleteResourceSchema>) {
  const tools = new ToolImplementations();

  try {
    return await tools.deleteResource(args.id);
  } catch (error) {
    throw new Error(
      `Failed to delete resource: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}