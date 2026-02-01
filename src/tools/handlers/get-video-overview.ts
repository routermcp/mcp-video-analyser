/**
 * Handler for get_video_overview tool
 *
 * Provides a cached video analysis - returns cached result if available,
 * otherwise performs analysis and caches the result.
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as v from "valibot";
import { providerRegistry } from "../../providers/index.js";
import type { ProviderName } from "../../types/index.js";
import { getCacheStats, getCachedAnalysis, saveAnalysisToCache } from "../../utils/cache.js";

/**
 * Default prompt for video overview
 */
const DEFAULT_OVERVIEW_PROMPT = `Provide a comprehensive overview of this video. Include:
1. A brief summary of the video content
2. Key topics or themes covered
3. Important visual elements or scenes
4. Any text, graphics, or notable audio content
5. The overall tone and purpose of the video

Be concise but thorough.`;

/**
 * Input schema for get_video_overview
 */
const GetVideoOverviewSchema = v.object({
  filePath: v.pipe(v.string(), v.minLength(1)),
  provider: v.optional(v.picklist(["google", "kimi"])),
  model: v.optional(v.string()),
  forceRefresh: v.optional(v.boolean()),
});

type GetVideoOverviewInput = v.InferOutput<typeof GetVideoOverviewSchema>;

/**
 * Handle get_video_overview tool call
 */
export async function handleGetVideoOverview(args: unknown): Promise<CallToolResult> {
  try {
    // Validate input
    const input = v.parse(GetVideoOverviewSchema, args) as GetVideoOverviewInput;
    const { filePath, forceRefresh = false } = input;

    // Check cache first (unless force refresh is requested)
    if (!forceRefresh) {
      const cached = getCachedAnalysis(filePath, DEFAULT_OVERVIEW_PROMPT);

      if (cached) {
        const cacheInfo = [
          "",
          "---",
          `*Cached analysis from ${new Date(cached.analyzedAt).toLocaleString()}*`,
          `*Provider: ${cached.provider} | Model: ${cached.model}*`,
        ].join("\n");

        return {
          content: [
            {
              type: "text",
              text: cached.result + cacheInfo,
            },
          ],
        };
      }
    }

    // No cache hit, perform analysis
    const providerName = input.provider as ProviderName | undefined;
    const provider = providerRegistry.getConfigured(providerName);

    if (!provider) {
      const message = providerName
        ? `Provider '${providerName}' is not configured. Run 'mcp-video-analyser setup' first.`
        : "No provider is configured. Run 'mcp-video-analyser setup' first.";

      return {
        content: [{ type: "text", text: message }],
        isError: true,
      };
    }

    // Perform the analysis
    const result = await provider.analyzeVideo({
      filePath,
      prompt: DEFAULT_OVERVIEW_PROMPT,
      model: input.model,
    });

    // Save to cache
    saveAnalysisToCache(
      filePath,
      DEFAULT_OVERVIEW_PROMPT,
      result.text,
      result.provider,
      result.model,
      result.usage,
    );

    // Get cache stats for info
    const stats = getCacheStats();

    const analysisInfo = [
      "",
      "---",
      `*Fresh analysis | Provider: ${result.provider} | Model: ${result.model}*`,
      result.usage?.inputTokens
        ? `*Tokens: ${result.usage.inputTokens} input, ${result.usage.outputTokens} output*`
        : "",
      `*Cached for future requests (${stats.totalEntries} cached analyses)*`,
    ]
      .filter(Boolean)
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: result.text + analysisInfo,
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    // Check for validation errors
    if (error instanceof v.ValiError) {
      const issues = error.issues.map((i) => {
        const path = i.path?.map((p: { key: string | number }) => p.key).join(".") || "input";
        return `${path}: ${i.message}`;
      });
      return {
        content: [
          {
            type: "text",
            text: `Invalid input: ${issues.join(", ")}`,
          },
        ],
        isError: true,
      };
    }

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
