/**
 * MCP tool definitions
 */

import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import {
  analyzeVideoInputSchema,
  getConfigInputSchema,
  listProvidersInputSchema,
  valibotToJsonSchema,
} from "../utils/schemas.js";

export const toolDefinitions: Tool[] = [
  {
    name: "analyze_video",
    description:
      "Analyze a local video file using AI vision models. " +
      "Supports Google Gemini and Moonshot Kimi providers. " +
      "The video file must be a valid video format (mp4, webm, mov, avi, mkv) " +
      "and within the configured size limit.",
    inputSchema: valibotToJsonSchema(analyzeVideoInputSchema),
  },
  {
    name: "list_providers",
    description:
      "List all available video analysis providers and their supported models. " +
      "Shows which providers are enabled and configured.",
    inputSchema: valibotToJsonSchema(listProvidersInputSchema),
  },
  {
    name: "get_config",
    description:
      "Get the current configuration. " +
      "API keys are masked for security. " +
      "Shows default provider, models, and video settings.",
    inputSchema: valibotToJsonSchema(getConfigInputSchema),
  },
];
