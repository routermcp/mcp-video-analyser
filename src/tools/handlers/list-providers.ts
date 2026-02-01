/**
 * Handler for list_providers tool
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { loadConfig } from "../../config/index.js";
import { providerRegistry } from "../../providers/index.js";

/**
 * Handle list_providers tool call
 */
export async function handleListProviders(_args: unknown): Promise<CallToolResult> {
  try {
    const config = loadConfig();
    // Use async method to fetch dynamic models from APIs
    const providerInfo = await providerRegistry.getProviderInfoAsync();

    const lines: string[] = ["# Available Providers", ""];

    for (const provider of providerInfo) {
      const statusIcon = provider.configured ? "✓" : "✗";
      const statusText = provider.configured
        ? "Configured"
        : provider.enabled
          ? "Enabled (missing API key)"
          : "Disabled";

      lines.push(`## ${provider.displayName} (${provider.name})`);
      lines.push(`- **Status:** ${statusIcon} ${statusText}`);
      lines.push(`- **Models:** ${provider.models.join(", ")}`);
      lines.push("");
    }

    if (config) {
      lines.push("---");
      lines.push("");
      lines.push(`**Default Provider:** ${config.defaultProvider}`);
      lines.push(`**Default Model:** ${config.defaultModel}`);
    } else {
      lines.push("---");
      lines.push("");
      lines.push("*No configuration found. Run 'mcp-video-analyser setup' to configure.*");
    }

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
          text: `Error listing providers: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
}
