/**
 * Handler for analyze_video tool
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as v from "valibot";
import { resolvePath } from "../../config/paths.js";
import { providerRegistry } from "../../providers/index.js";
import type { ProviderName } from "../../types/index.js";
import { analyzeVideoInputSchema } from "../../utils/schemas.js";

/**
 * Handle analyze_video tool call
 */
export async function handleAnalyzeVideo(args: unknown): Promise<CallToolResult> {
  try {
    // Parse and validate input
    const input = v.parse(analyzeVideoInputSchema, args);

    // Resolve the file path (handle ~ and relative paths)
    const filePath = resolvePath(input.filePath);

    // Get the appropriate provider
    const provider = providerRegistry.getConfigured(input.provider as ProviderName | undefined);

    if (!provider) {
      const requestedProvider = input.provider || "default";
      return {
        content: [
          {
            type: "text",
            text:
              `Error: No configured provider available. ` +
              `Requested: ${requestedProvider}. ` +
              `Please run 'mcp-video-analyser setup' to configure a provider.`,
          },
        ],
        isError: true,
      };
    }

    // Perform the analysis
    const result = await provider.analyzeVideo({
      filePath,
      prompt: input.prompt,
      model: input.model,
    });

    // Format the response
    const response = [
      `**Provider:** ${result.provider}`,
      `**Model:** ${result.model}`,
      "",
      "---",
      "",
      result.text,
    ];

    if (result.usage) {
      response.push(
        "",
        "---",
        "",
        `*Tokens: ${result.usage.inputTokens ?? "?"} input, ${result.usage.outputTokens ?? "?"} output*`,
      );
    }

    return {
      content: [
        {
          type: "text",
          text: response.join("\n"),
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    return {
      content: [
        {
          type: "text",
          text: `Error analyzing video: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
}
