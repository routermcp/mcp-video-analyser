/**
 * Config manager - load, save, and manage configuration
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import * as jsonc from "jsonc-parser";
import type { AppConfig, ConfigScope, ProviderName } from "../types/index.js";
import { resolveEnv } from "./env.js";
import { detectConfigScope, getActiveConfigPath, getConfigDir, getConfigPath } from "./paths.js";
import { getDefaultConfig, safeValidateConfig, validateConfig } from "./schema.js";

/**
 * Load and parse the config file
 * Returns the raw config with env var references unresolved
 */
export function loadRawConfig(): AppConfig | null {
  const configPath = getActiveConfigPath();

  if (!configPath || !existsSync(configPath)) {
    return null;
  }

  try {
    const content = readFileSync(configPath, "utf-8");
    const parsed = jsonc.parse(content);

    const validation = safeValidateConfig(parsed);
    if (!validation.success) {
      console.error(`Config validation error: ${validation.error}`);
      return null;
    }

    return validation.data as AppConfig;
  } catch (error) {
    console.error(`Failed to load config: ${error}`);
    return null;
  }
}

/**
 * Load raw config from a specific scope
 * Returns null if config doesn't exist for that scope
 */
export function loadRawConfigFromScope(scope: ConfigScope): AppConfig | null {
  const configPath = getConfigPath(scope);

  if (!existsSync(configPath)) {
    return null;
  }

  try {
    const content = readFileSync(configPath, "utf-8");
    const parsed = jsonc.parse(content);

    const validation = safeValidateConfig(parsed);
    if (!validation.success) {
      return null;
    }

    return validation.data as AppConfig;
  } catch {
    return null;
  }
}

/**
 * Load config with environment variables resolved
 */
export function loadConfig(): AppConfig | null {
  const rawConfig = loadRawConfig();

  if (!rawConfig) {
    return null;
  }

  // Resolve env vars in API keys
  return {
    ...rawConfig,
    providers: {
      google: {
        ...rawConfig.providers.google,
        apiKey: resolveEnv(rawConfig.providers.google.apiKey),
      },
      kimi: {
        ...rawConfig.providers.kimi,
        apiKey: resolveEnv(rawConfig.providers.kimi.apiKey),
      },
    },
  };
}

/**
 * Load config or return defaults if not found
 */
export function loadConfigOrDefault(): AppConfig {
  const config = loadConfig();
  return config ?? getDefaultConfig();
}

/**
 * Save config to file
 */
export function saveConfig(config: AppConfig, scope: ConfigScope): void {
  // Validate before saving
  validateConfig(config);

  const configDir = getConfigDir(scope);
  const configPath = getConfigPath(scope);

  // Ensure directory exists
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }

  // Format as JSONC with comments
  const content = formatConfigAsJsonc(config);

  writeFileSync(configPath, content, "utf-8");
}

/**
 * Format config object as JSONC with helpful comments
 */
function formatConfigAsJsonc(config: AppConfig): string {
  const lines: string[] = [
    "{",
    "  // Default provider for video analysis (google | kimi)",
    `  "defaultProvider": "${config.defaultProvider}",`,
    "",
    "  // Default model when not specified in request",
    `  "defaultModel": "${config.defaultModel}",`,
    "",
    "  // Provider configurations",
    // biome-ignore lint/suspicious/noTemplateCurlyInString: intentional documentation of env var syntax
    "  // API keys support: plain text, $ENV_VAR, ${ENV_VAR}, ${ENV_VAR:fallback}",
    '  "providers": {',
    '    "google": {',
    `      "apiKey": "${config.providers.google.apiKey}",`,
    `      "enabled": ${config.providers.google.enabled}`,
    "    },",
    '    "kimi": {',
    `      "apiKey": "${config.providers.kimi.apiKey}",`,
    `      "baseUrl": "${config.providers.kimi.baseUrl}",`,
    `      "enabled": ${config.providers.kimi.enabled}`,
    "    }",
    "  },",
    "",
    "  // Video validation settings",
    '  "video": {',
    `    "maxSizeMB": ${config.video.maxSizeMB},`,
    `    "supportedFormats": ${JSON.stringify(config.video.supportedFormats)}`,
    "  },",
    "",
    "  // Analysis defaults",
    '  "analysis": {',
    `    "temperature": ${config.analysis.temperature},`,
    `    "maxTokens": ${config.analysis.maxTokens}`,
    "  }",
    "}",
  ];

  return lines.join("\n");
}

/**
 * Check if a config exists
 */
export function configExists(): boolean {
  return getActiveConfigPath() !== null;
}

/**
 * Get current config scope
 */
export function getCurrentScope(): ConfigScope | null {
  return detectConfigScope();
}

/**
 * Check if a specific provider is configured and enabled
 */
export function isProviderConfigured(provider: ProviderName): boolean {
  const config = loadConfig();

  if (!config) {
    return false;
  }

  const providerConfig = config.providers[provider];
  return providerConfig.enabled && providerConfig.apiKey.length > 0;
}

/**
 * Get the effective provider to use (respects defaults and fallbacks)
 */
export function getEffectiveProvider(requested?: ProviderName): ProviderName | null {
  const config = loadConfig();

  if (!config) {
    return null;
  }

  // If a specific provider was requested, check if it's available
  if (requested) {
    if (isProviderConfigured(requested)) {
      return requested;
    }
    return null;
  }

  // Use default provider if configured
  if (isProviderConfigured(config.defaultProvider)) {
    return config.defaultProvider;
  }

  // Fallback: try any enabled provider
  const providers: ProviderName[] = ["google", "kimi"];
  for (const p of providers) {
    if (isProviderConfigured(p)) {
      return p;
    }
  }

  return null;
}

/**
 * Get the effective model to use
 */
export function getEffectiveModel(provider: ProviderName, requested?: string): string {
  const config = loadConfig();

  if (requested) {
    return requested;
  }

  if (config?.defaultModel) {
    return config.defaultModel;
  }

  // Default models per provider
  return provider === "google" ? "gemini-2.5-flash" : "kimi-k2.5";
}
