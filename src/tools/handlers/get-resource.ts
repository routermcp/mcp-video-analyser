import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { getResourceSchema } from "../../utils/schemas.js";

export async function getResource(args: v.InferOutput<typeof getResourceSchema>) {
  const tools = new ToolImplementations();

  try {
    return await tools.getResource(args.id);
  } catch (error) {
    throw new Error(
      `Failed to get resource: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}