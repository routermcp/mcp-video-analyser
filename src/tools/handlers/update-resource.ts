import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { updateResourceSchema } from "../../utils/schemas.js";

export async function updateResource(args: v.InferOutput<typeof updateResourceSchema>) {
  const tools = new ToolImplementations();

  try {
    const { id, ...updateData } = args;
    return await tools.updateResource(id, updateData);
  } catch (error) {
    throw new Error(
      `Failed to update resource: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}