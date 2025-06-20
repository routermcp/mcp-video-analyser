import type * as v from "valibot";
import { ToolImplementations } from "../shared.js";
import type { createResourceSchema } from "../../utils/schemas.js";

export async function createResource(args: v.InferOutput<typeof createResourceSchema>) {
  const tools = new ToolImplementations();

  try {
    return await tools.createResource({
      name: args.name,
      description: args.description,
      status: args.status || "active",
    });
  } catch (error) {
    throw new Error(
      `Failed to create resource: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}