/**
 * Valibot schemas for MCP tool inputs
 */

import * as v from "valibot";

/**
 * Schema for analyze_video tool input
 */
export const analyzeVideoInputSchema = v.object({
  filePath: v.pipe(v.string(), v.minLength(1, "File path is required")),
  prompt: v.pipe(v.string(), v.minLength(1, "Prompt is required")),
  provider: v.optional(v.picklist(["google", "kimi"])),
  model: v.optional(v.string()),
});

export type AnalyzeVideoInput = v.InferOutput<typeof analyzeVideoInputSchema>;

/**
 * Schema for list_providers tool input (no inputs)
 */
export const listProvidersInputSchema = v.object({});

export type ListProvidersInput = v.InferOutput<typeof listProvidersInputSchema>;

/**
 * Schema for get_config tool input (no inputs)
 */
export const getConfigInputSchema = v.object({});

export type GetConfigInput = v.InferOutput<typeof getConfigInputSchema>;

/**
 * Schema for get_video_overview tool input
 */
export const getVideoOverviewInputSchema = v.object({
  filePath: v.pipe(v.string(), v.minLength(1, "File path is required")),
  provider: v.optional(v.picklist(["google", "kimi"])),
  model: v.optional(v.string()),
  forceRefresh: v.optional(v.boolean()),
});

export type GetVideoOverviewInput = v.InferOutput<typeof getVideoOverviewInputSchema>;

/**
 * JSON Schema type for MCP tools - matches the SDK's expected type
 */
export interface JsonSchema {
  [x: string]: unknown;
  type: "object";
  properties?: { [x: string]: object };
  required?: string[];
}

/**
 * Convert Valibot schema to JSON Schema for MCP
 */
export function valibotToJsonSchema(schema: v.GenericSchema): JsonSchema {
  // Simple conversion for our object schemas
  if (schema.type === "object") {
    const objectSchema = schema as v.ObjectSchema<v.ObjectEntries, undefined>;

    const properties: { [x: string]: object } = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(objectSchema.entries)) {
      const fieldSchema = value as v.GenericSchema;
      properties[key] = convertField(fieldSchema, key);

      // Check if field is required (not optional)
      if (fieldSchema.type !== "optional") {
        required.push(key);
      }
    }

    return {
      type: "object" as const,
      properties,
      required: required.length > 0 ? required : undefined,
    };
  }

  return { type: "object" as const, properties: {} };
}

function convertField(schema: v.GenericSchema, name: string): object {
  // Handle optional wrapper
  if (schema.type === "optional") {
    const optionalSchema = schema as v.OptionalSchema<v.GenericSchema, undefined>;
    return convertField(optionalSchema.wrapped, name);
  }

  // Handle pipe (validation chain)
  if (schema.type === "pipe") {
    // biome-ignore lint/suspicious/noExplicitAny: accessing internal pipe structure
    const pipeSchema = schema as any;
    if (pipeSchema.pipe && pipeSchema.pipe.length > 0) {
      return convertField(pipeSchema.pipe[0], name);
    }
  }

  // Handle string
  if (schema.type === "string") {
    return {
      type: "string",
      description: getFieldDescription(name),
    };
  }

  // Handle picklist (enum)
  if (schema.type === "picklist") {
    const picklistSchema = schema as v.PicklistSchema<v.PicklistOptions, undefined>;
    return {
      type: "string",
      enum: picklistSchema.options,
      description: getFieldDescription(name),
    };
  }

  // Handle number
  if (schema.type === "number") {
    return {
      type: "number",
      description: getFieldDescription(name),
    };
  }

  // Handle boolean
  if (schema.type === "boolean") {
    return {
      type: "boolean",
      description: getFieldDescription(name),
    };
  }

  return { type: "string" };
}

function getFieldDescription(name: string): string {
  const descriptions: Record<string, string> = {
    filePath: "Absolute path to the local video file",
    prompt: "The prompt/question to ask about the video content",
    provider: "Provider to use: google or kimi (defaults to config default)",
    model: "Specific model to use (defaults to config default)",
    forceRefresh: "If true, bypass cache and perform fresh analysis (default: false)",
  };

  return descriptions[name] ?? "";
}
