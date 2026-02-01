/**
 * Provider interface and types
 */

import type { ProviderName, VideoAnalysisRequest, VideoAnalysisResponse } from "../types/index.js";

/**
 * Video provider interface
 * All providers must implement this interface
 */
export interface VideoProvider {
  /**
   * Provider identifier (e.g., "google", "kimi")
   */
  readonly name: ProviderName;

  /**
   * Human-readable display name
   */
  readonly displayName: string;

  /**
   * List of supported models
   */
  readonly models: readonly string[];

  /**
   * Check if provider is configured with valid credentials
   */
  isConfigured(): boolean;

  /**
   * Get the default model for this provider
   */
  getDefaultModel(): string;

  /**
   * Analyze a video file with the given prompt
   */
  analyzeVideo(request: VideoAnalysisRequest): Promise<VideoAnalysisResponse>;

  /**
   * Optional: Validate API key by making a test request
   */
  validateApiKey?(): Promise<boolean>;
}

/**
 * Provider factory function type
 */
export type ProviderFactory = () => VideoProvider;

/**
 * Provider registration entry
 */
export interface ProviderRegistration {
  name: ProviderName;
  displayName: string;
  factory: ProviderFactory;
}
