import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { listItemsSchema } from "../../utils/schemas.js";

export async function listItems(args: v.InferOutput<typeof listItemsSchema>) {
  const tools = new ToolImplementations();

  try {
    return await tools.listItems(args.resourceId);
  } catch (error) {
    throw new Error(
      `Failed to list items: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}