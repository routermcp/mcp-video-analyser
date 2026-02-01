/**
 * Moonshot Kimi provider implementation
 */

import { loadConfig } from "../../config/index.js";
import { KIMI_MODELS } from "../../config/schema.js";
import type { VideoAnalysisRequest, VideoAnalysisResponse } from "../../types/index.js";
import { fileToBase64DataUrl, validateVideoFile } from "../../utils/video.js";
import type { VideoProvider } from "../types.js";

/**
 * Kimi API response types (OpenAI-compatible)
 */
interface KimiChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Moonshot Kimi video analysis provider
 */
export class KimiProvider implements VideoProvider {
  readonly name = "kimi" as const;
  readonly displayName = "Moonshot Kimi";
  readonly models = KIMI_MODELS;

  /**
   * Get API key from config
   */
  private getApiKey(): string | null {
    const config = loadConfig();
    return config?.providers.kimi.apiKey || null;
  }

  /**
   * Get base URL from config
   */
  private getBaseUrl(): string {
    const config = loadConfig();
    return config?.providers.kimi.baseUrl || "https://api.moonshot.ai/v1";
  }

  /**
   * Check if provider is configured
   */
  isConfigured(): boolean {
    const config = loadConfig();
    if (!config) {
      return false;
    }

    const { kimi } = config.providers;
    return kimi.enabled && kimi.apiKey.length > 0;
  }

  /**
   * Get default model
   */
  getDefaultModel(): string {
    return "kimi-k2.5";
  }

  /**
   * Analyze a video file
   */
  async analyzeVideo(request: VideoAnalysisRequest): Promise<VideoAnalysisResponse> {
    const config = loadConfig();
    if (!config) {
      throw new Error("No configuration found. Run 'mcp-video-analyser setup' first.");
    }

    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error("Kimi API key not configured");
    }

    // Validate the video file
    const validation = validateVideoFile(request.filePath, config.video);
    if (!validation.valid) {
      throw new Error(`Video validation failed: ${validation.error}`);
    }

    const model = request.model || this.getDefaultModel();
    const baseUrl = this.getBaseUrl();

    // Convert video to base64 data URL
    const dataUrl = fileToBase64DataUrl(request.filePath);

    // Make the API request
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: request.prompt },
              {
                type: "image_url",
                image_url: { url: dataUrl },
              },
            ],
          },
        ],
        temperature: request.options?.temperature ?? config.analysis.temperature,
        max_tokens: request.options?.maxTokens ?? config.analysis.maxTokens,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Kimi API error (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as KimiChatResponse;

    if (!data.choices || data.choices.length === 0) {
      throw new Error("No response from Kimi API");
    }

    return {
      text: data.choices[0].message.content,
      model,
      provider: this.name,
      usage: data.usage
        ? {
            inputTokens: data.usage.prompt_tokens,
            outputTokens: data.usage.completion_tokens,
          }
        : undefined,
    };
  }

  /**
   * Validate API key by making a simple request
   */
  async validateApiKey(): Promise<boolean> {
    try {
      const apiKey = this.getApiKey();
      if (!apiKey) {
        return false;
      }

      const baseUrl = this.getBaseUrl();

      // Make a minimal request to validate the API key
      const response = await fetch(`${baseUrl}/models`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });

      return response.ok;
    } catch (_error) {
      return false;
    }
  }
}

/**
 * Create a new Kimi provider instance
 */
export function createKimiProvider(): KimiProvider {
  return new KimiProvider();
}
