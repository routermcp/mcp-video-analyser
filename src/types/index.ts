/**
 * Shared TypeScript types for mcp-video-analyser
 */

export type ConfigScope = "user" | "project";

export type ProviderName = "google" | "kimi";

export interface ProviderConfig {
  apiKey: string;
  enabled: boolean;
  baseUrl?: string;
}

export interface GoogleProviderConfig extends ProviderConfig {}

export interface KimiProviderConfig extends ProviderConfig {
  baseUrl: string;
}

export interface VideoConfig {
  maxSizeMB: number;
  supportedFormats: string[];
}

export interface AnalysisConfig {
  temperature: number;
  maxTokens: number;
}

export interface AppConfig {
  defaultProvider: ProviderName;
  defaultModel: string;
  providers: {
    google: GoogleProviderConfig;
    kimi: KimiProviderConfig;
  };
  video: VideoConfig;
  analysis: AnalysisConfig;
}

export interface VideoAnalysisRequest {
  filePath: string;
  prompt: string;
  model?: string;
  options?: {
    temperature?: number;
    maxTokens?: number;
  };
}

export interface VideoAnalysisResponse {
  text: string;
  model: string;
  provider: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export interface VideoValidationResult {
  valid: boolean;
  error?: string;
  mimeType?: string;
  sizeBytes?: number;
  sizeMB?: number;
}

export interface ProviderInfo {
  name: ProviderName;
  displayName: string;
  enabled: boolean;
  configured: boolean;
  models: readonly string[];
}
