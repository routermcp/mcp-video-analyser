/**
 * Tool handlers registry
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { handleAnalyzeVideo } from "./analyze-video.js";
import { handleGetConfig } from "./get-config.js";
import { handleGetVideoOverview } from "./get-video-overview.js";
import { handleListProviders } from "./list-providers.js";

type ToolHandler = (args: unknown) => Promise<CallToolResult>;

/**
 * Map of tool names to their handlers
 */
export const handlers: Record<string, ToolHandler> = {
  analyze_video: handleAnalyzeVideo,
  get_video_overview: handleGetVideoOverview,
  list_providers: handleListProviders,
  get_config: handleGetConfig,
};
