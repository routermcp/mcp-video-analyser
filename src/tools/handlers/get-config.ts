/**
 * Handler for get_config tool
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { getSafeDisplayValue } from "../../config/env.js";
import { getCurrentScope, loadRawConfig } from "../../config/index.js";
import { getConfigPath } from "../../config/paths.js";

/**
 * Handle get_config tool call
 */
export async function handleGetConfig(_args: unknown): Promise<CallToolResult> {
  try {
    const config = loadRawConfig();
    const scope = getCurrentScope();

    if (!config || !scope) {
      return {
        content: [
          {
            type: "text",
            text: "No configuration found.\n\nRun `mcp-video-analyser setup` to create a configuration.",
          },
        ],
      };
    }

    const configPath = getConfigPath(scope);

    const lines: string[] = [
      "# Current Configuration",
      "",
      `**Config File:** ${configPath}`,
      `**Scope:** ${scope}`,
      "",
      "---",
      "",
      "## Defaults",
      "",
      `- **Default Provider:** ${config.defaultProvider}`,
      `- **Default Model:** ${config.defaultModel}`,
      "",
      "## Providers",
      "",
      "### Google Gemini",
      `- **Enabled:** ${config.providers.google.enabled ? "Yes" : "No"}`,
      `- **API Key:** ${getSafeDisplayValue(config.providers.google.apiKey)}`,
      "",
      "### Moonshot Kimi",
      `- **Enabled:** ${config.providers.kimi.enabled ? "Yes" : "No"}`,
      `- **API Key:** ${getSafeDisplayValue(config.providers.kimi.apiKey)}`,
      `- **Base URL:** ${config.providers.kimi.baseUrl}`,
      "",
      "## Video Settings",
      "",
      `- **Max Size:** ${config.video.maxSizeMB} MB`,
      `- **Supported Formats:** ${config.video.supportedFormats.join(", ")}`,
      "",
      "## Analysis Settings",
      "",
      `- **Temperature:** ${config.analysis.temperature}`,
      `- **Max Tokens:** ${config.analysis.maxTokens}`,
    ];

    return {
      content: [
        {
          type: "text",
          text: lines.join("\n"),
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    return {
      content: [
        {
          type: "text",
          text: `Error getting config: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
}
