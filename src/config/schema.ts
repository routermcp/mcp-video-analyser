/**
 * Config schema using Valibot for validation
 */

import * as v from "valibot";
import type { AppConfig } from "../types/index.js";

// Provider config schemas
const GoogleProviderConfigSchema = v.object({
  apiKey: v.string(),
  enabled: v.boolean(),
});

const KimiProviderConfigSchema = v.object({
  apiKey: v.string(),
  enabled: v.boolean(),
  baseUrl: v.string(),
});

const ProvidersConfigSchema = v.object({
  google: GoogleProviderConfigSchema,
  kimi: KimiProviderConfigSchema,
});

// Video config schema
const VideoConfigSchema = v.object({
  maxSizeMB: v.pipe(v.number(), v.minValue(1), v.maxValue(2048)),
  supportedFormats: v.array(v.string()),
});

// Analysis config schema
const AnalysisConfigSchema = v.object({
  temperature: v.pipe(v.number(), v.minValue(0), v.maxValue(2)),
  maxTokens: v.pipe(v.number(), v.minValue(1), v.maxValue(128000)),
});

// Main config schema
export const AppConfigSchema = v.object({
  defaultProvider: v.picklist(["google", "kimi"]),
  defaultModel: v.string(),
  providers: ProvidersConfigSchema,
  video: VideoConfigSchema,
  analysis: AnalysisConfigSchema,
});

/**
 * Validate a config object
 */
export function validateConfig(config: unknown): v.InferOutput<typeof AppConfigSchema> {
  return v.parse(AppConfigSchema, config);
}

/**
 * Safely validate a config object, returning errors instead of throwing
 */
export function safeValidateConfig(config: unknown): {
  success: boolean;
  data?: AppConfig;
  error?: string;
} {
  const result = v.safeParse(AppConfigSchema, config);

  if (result.success) {
    return {
      success: true,
      data: result.output as AppConfig,
    };
  }

  // Format validation errors
  const errors = result.issues.map((issue) => {
    const path = issue.path?.map((p) => p.key).join(".") || "root";
    return `${path}: ${issue.message}`;
  });

  return {
    success: false,
    error: errors.join("; "),
  };
}

/**
 * Get default config with all providers disabled
 */
export function getDefaultConfig(): AppConfig {
  return {
    defaultProvider: "google",
    defaultModel: "gemini-2.5-flash",
    providers: {
      google: {
        // biome-ignore lint/suspicious/noTemplateCurlyInString: intentional env var reference for config template
        apiKey: "${GOOGLE_API_KEY}",
        enabled: false,
      },
      kimi: {
        // biome-ignore lint/suspicious/noTemplateCurlyInString: intentional env var reference for config template
        apiKey: "${MOONSHOT_API_KEY}",
        baseUrl: "https://api.moonshot.ai/v1",
        enabled: false,
      },
    },
    video: {
      maxSizeMB: 100,
      supportedFormats: ["mp4", "webm", "mov", "avi", "mkv"],
    },
    analysis: {
      temperature: 0.6,
      maxTokens: 8192,
    },
  };
}

/**
 * Google Gemini models that support video (fallback list)
 * For dynamic model fetching, use the provider's fetchModels() method
 * @deprecated Use provider.fetchModels() for dynamic model list
 */
export const GOOGLE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
  "gemini-1.5-flash",
] as const;

/**
 * Moonshot Kimi models that support video
 */
export const KIMI_MODELS = ["kimi-k2.5", "kimi-k2"] as const;

/**
 * Get models for a specific provider (synchronous, uses fallback/cache)
 * For dynamic model fetching, use providerRegistry.getProviderInfoAsync()
 */
export function getModelsForProvider(provider: "google" | "kimi"): readonly string[] {
  return provider === "google" ? GOOGLE_MODELS : KIMI_MODELS;
}

/**
 * Get default model for a specific provider
 */
export function getDefaultModelForProvider(provider: "google" | "kimi"): string {
  return provider === "google" ? "gemini-2.5-flash" : "kimi-k2.5";
}
