import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { createItemSchema } from "../../utils/schemas.js";

export async function createItem(args: v.InferOutput<typeof createItemSchema>) {
  const tools = new ToolImplementations();

  try {
    const { resourceId, ...itemData } = args;
    return await tools.createItem(resourceId, itemData);
  } catch (error) {
    throw new Error(
      `Failed to create item: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}