/**
 * Setup command - interactive configuration wizard
 */

import { saveConfig } from "../../config/index.js";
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

  // Get config from defaults
  const config = getDefaultConfig();

  // 1. Ask for scope (or use provided)
  const scope = options.scope ?? (await askConfigScope());

  // 2. Ask for default provider
  const defaultProvider = await askDefaultProvider();
  config.defaultProvider = defaultProvider;

  // 3. Configure the default provider first
  await configureProvider(config, defaultProvider);

  // Set default model based on provider
  config.defaultModel = getDefaultModelForProvider(defaultProvider);

  // 4. Ask to configure the other provider
  const otherProvider: ProviderName = defaultProvider === "google" ? "kimi" : "google";
  const configureOther = await askConfigureProvider(
    otherProvider === "google" ? "Google Gemini" : "Moonshot Kimi",
  );

  if (configureOther) {
    await configureProvider(config, otherProvider);
  } else {
    // Keep other provider disabled
    config.providers[otherProvider].enabled = false;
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
async function configureProvider(config: AppConfig, provider: ProviderName): Promise<void> {
  const displayName = provider === "google" ? "Google Gemini" : "Moonshot Kimi";

  // Ask for API key
  const apiKey = await askApiKey(displayName);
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
