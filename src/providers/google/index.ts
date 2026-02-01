/**
 * Google Gemini provider implementation
 */

import { createPartFromUri, createUserContent, GoogleGenAI } from "@google/genai";
import { loadConfig } from "../../config/index.js";
import type { VideoAnalysisRequest, VideoAnalysisResponse } from "../../types/index.js";
import { getVideoMimeType, validateVideoFile } from "../../utils/video.js";
import type { VideoProvider } from "../types.js";
import { extractFileInfo, waitForFileProcessing } from "./file-api.js";
import {
  FALLBACK_GOOGLE_MODELS,
  fetchVideoCapableModels,
  getVideoCapableModelsSync,
} from "./models.js";

/**
 * Google Gemini video analysis provider
 */
export class GoogleProvider implements VideoProvider {
  readonly name = "google" as const;
  readonly displayName = "Google Gemini";

  /**
   * Static models list (fallback)
   * Use fetchModels() for dynamic fetching
   */
  get models(): readonly string[] {
    return getVideoCapableModelsSync();
  }

  private client: GoogleGenAI | null = null;

  /**
   * Get or create the GoogleGenAI client
   */
  private getClient(): GoogleGenAI {
    if (this.client) {
      return this.client;
    }

    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error("Google API key not configured");
    }

    this.client = new GoogleGenAI({ apiKey });
    return this.client;
  }

  /**
   * Get API key from config
   */
  private getApiKey(): string | null {
    const config = loadConfig();
    return config?.providers.google.apiKey || null;
  }

  /**
   * Check if provider is configured
   */
  isConfigured(): boolean {
    const config = loadConfig();
    if (!config) {
      return false;
    }

    const { google } = config.providers;
    return google.enabled && google.apiKey.length > 0;
  }

  /**
   * Get default model
   */
  getDefaultModel(): string {
    return "gemini-2.5-flash";
  }

  /**
   * Analyze a video file
   */
  async analyzeVideo(request: VideoAnalysisRequest): Promise<VideoAnalysisResponse> {
    const config = loadConfig();
    if (!config) {
      throw new Error("No configuration found. Run 'mcp-video-analyser setup' first.");
    }

    // Validate the video file
    const validation = validateVideoFile(request.filePath, config.video);
    if (!validation.valid) {
      throw new Error(`Video validation failed: ${validation.error}`);
    }

    const ai = this.getClient();
    const model = request.model || this.getDefaultModel();
    const mimeType = getVideoMimeType(request.filePath);

    if (!mimeType) {
      throw new Error(`Cannot determine MIME type for: ${request.filePath}`);
    }

    // 1. Upload the video file
    const uploadedFile = await ai.files.upload({
      file: request.filePath,
      config: { mimeType },
    });

    const fileInfo = extractFileInfo(uploadedFile);

    try {
      // 2. Wait for processing to complete
      await waitForFileProcessing(ai, fileInfo.name);

      // 3. Generate content with the video
      const response = await ai.models.generateContent({
        model,
        contents: createUserContent([
          createPartFromUri(fileInfo.uri, fileInfo.mimeType),
          request.prompt,
        ]),
        config: {
          temperature: request.options?.temperature ?? config.analysis.temperature,
          maxOutputTokens: request.options?.maxTokens ?? config.analysis.maxTokens,
        },
      });

      const text = response.text ?? "";

      return {
        text,
        model,
        provider: this.name,
        usage: {
          inputTokens: response.usageMetadata?.promptTokenCount,
          outputTokens: response.usageMetadata?.candidatesTokenCount,
        },
      };
    } finally {
      // 4. Clean up: delete the uploaded file
      try {
        await ai.files.delete({ name: fileInfo.name });
      } catch (_error) {
        // Log but don't fail if cleanup fails
        console.error(`Warning: Failed to delete uploaded file: ${fileInfo.name}`);
      }
    }
  }

  /**
   * Validate API key by making a simple request
   */
  async validateApiKey(): Promise<boolean> {
    try {
      const ai = this.getClient();
      // List models as a simple validation
      await ai.models.list();
      return true;
    } catch (_error) {
      return false;
    }
  }

  /**
   * Fetch video-capable models dynamically from the Google API
   * Returns cached results if available, otherwise fetches from API
   */
  async fetchModels(): Promise<readonly string[]> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      // Return fallback if no API key configured
      return FALLBACK_GOOGLE_MODELS;
    }

    return fetchVideoCapableModels(apiKey);
  }
}

/**
 * Create a new Google provider instance
 */
export function createGoogleProvider(): GoogleProvider {
  return new GoogleProvider();
}
