/**
 * Setup command - interactive configuration wizard
 */

import { loadRawConfigFromScope, saveConfig } from "../../config/index.js";
import { getConfigPath } from "../../config/paths.js";
import { getDefaultConfig, getDefaultModelForProvider } from "../../config/schema.js";
import type { AppConfig, ConfigScope, ProviderName } from "../../types/index.js";
import {
  askApiKey,
  askConfigScope,
  askConfigureProvider,
  askDefaultProvider,
  askGoogleModel,
  askKimiModel,
  logSuccess,
  showIntro,
  showNote,
  showOutro,
} from "../prompts.js";

interface SetupOptions {
  scope?: ConfigScope;
}

/**
 * Run the setup wizard
 */
export async function runSetup(options: SetupOptions = {}): Promise<void> {
  showIntro();

  // 1. Ask for scope (or use provided)
  const scope = options.scope ?? (await askConfigScope());

  // Load existing config for this scope (if any)
  const existingConfig = loadRawConfigFromScope(scope);

  // Start with defaults, will merge with existing values
  const config = getDefaultConfig();

  // 2. Ask for default provider
  const defaultProvider = await askDefaultProvider();
  config.defaultProvider = defaultProvider;

  // 3. Configure the default provider first
  await configureProvider(config, defaultProvider, existingConfig);

  // Set default model based on provider
  config.defaultModel = getDefaultModelForProvider(defaultProvider);

  // 4. Ask to configure the other provider
  const otherProvider: ProviderName = defaultProvider === "google" ? "kimi" : "google";
  const configureOther = await askConfigureProvider(
    otherProvider === "google" ? "Google Gemini" : "Moonshot Kimi",
  );

  if (configureOther) {
    await configureProvider(config, otherProvider, existingConfig);
  } else {
    // Keep other provider disabled (but preserve existing API key if any)
    config.providers[otherProvider].enabled = false;
    if (existingConfig?.providers[otherProvider]?.apiKey) {
      config.providers[otherProvider].apiKey = existingConfig.providers[otherProvider].apiKey;
    }
  }

  // 5. Save the config
  try {
    saveConfig(config, scope);
    const configPath = getConfigPath(scope);

    showNote(
      `You can now use mcp-video-analyser with your configured providers.\n` +
        `To start the MCP server, run: mcp-video-analyser\n` +
        `Or configure it in your MCP client.`,
      "Next steps",
    );

    showOutro(configPath);
  } catch (error) {
    throw new Error(`Failed to save configuration: ${error}`);
  }
}

/**
 * Configure a specific provider
 */
async function configureProvider(
  config: AppConfig,
  provider: ProviderName,
  existingConfig: AppConfig | null,
): Promise<void> {
  const displayName = provider === "google" ? "Google Gemini" : "Moonshot Kimi";

  // Get existing API key if available
  const existingApiKey = existingConfig?.providers[provider]?.apiKey;

  // Ask for API key (with existing value pre-filled if available)
  const apiKey = await askApiKey(displayName, existingApiKey);
  config.providers[provider].apiKey = apiKey;
  config.providers[provider].enabled = true;

  // Ask for default model (pass API key for dynamic fetching)
  if (provider === "google") {
    const model = await askGoogleModel(apiKey);
    if (config.defaultProvider === "google") {
      config.defaultModel = model;
    }
  } else {
    const model = await askKimiModel();
    if (config.defaultProvider === "kimi") {
      config.defaultModel = model;
    }
  }

  logSuccess(`${displayName} configured successfully`);
}
