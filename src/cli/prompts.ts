/**
 * CLI prompts helpers using @clack/prompts
 */

import * as p from "@clack/prompts";
import pc from "picocolors";
import { KIMI_MODELS } from "../config/schema.js";
import { FALLBACK_GOOGLE_MODELS, fetchVideoCapableModels } from "../providers/google/models.js";
import type { ConfigScope, ProviderName } from "../types/index.js";

/**
 * Check if user cancelled the prompt
 */
export function isCancel(value: unknown): value is symbol {
  return p.isCancel(value);
}

/**
 * Handle cancel action - exit gracefully
 */
export function handleCancel(): never {
  p.cancel("Setup cancelled.");
  process.exit(0);
}

/**
 * Ask for config scope (user or project)
 */
export async function askConfigScope(): Promise<ConfigScope> {
  const scope = await p.select({
    message: "Where would you like to save the configuration?",
    options: [
      {
        value: "user",
        label: "User scope",
        hint: "~/.config/mcp-video-analyser/config.jsonc",
      },
      {
        value: "project",
        label: "Project scope",
        hint: "./.config/mcp-video-analyser/config.jsonc",
      },
    ],
  });

  if (isCancel(scope)) {
    handleCancel();
  }

  return scope as ConfigScope;
}

/**
 * Ask for default provider
 */
export async function askDefaultProvider(): Promise<ProviderName> {
  const provider = await p.select({
    message: "Select your default provider:",
    options: [
      {
        value: "google",
        label: "Google Gemini",
        hint: "gemini-2.5-flash, gemini-2.5-pro, etc.",
      },
      {
        value: "kimi",
        label: "Moonshot Kimi",
        hint: "kimi-k2.5, kimi-k2",
      },
    ],
  });

  if (isCancel(provider)) {
    handleCancel();
  }

  return provider as ProviderName;
}

/**
 * Ask if user wants to configure a specific provider
 */
export async function askConfigureProvider(providerName: string): Promise<boolean> {
  const configure = await p.confirm({
    message: `Configure ${providerName} provider?`,
    initialValue: true,
  });

  if (isCancel(configure)) {
    handleCancel();
  }

  return configure;
}

/**
 * Ask for API key
 * If initialValue is provided, it will be shown as the default
 */
export async function askApiKey(providerName: string, initialValue?: string): Promise<string> {
  const apiKey = await p.text({
    message: `Enter ${providerName} API Key (or env var like \${GOOGLE_API_KEY}):`,
    // biome-ignore lint/suspicious/noTemplateCurlyInString: intentional placeholder showing env var syntax
    placeholder: initialValue || "${GOOGLE_API_KEY}",
    initialValue: initialValue,
    validate: (value) => {
      if (!value || value.trim().length === 0) {
        return "API key is required";
      }
    },
  });

  if (isCancel(apiKey)) {
    handleCancel();
  }

  return apiKey;
}

/**
 * Ask for default Google model
 * If apiKey is provided, fetches models dynamically from the API
 */
export async function askGoogleModel(apiKey?: string): Promise<string> {
  // Fetch models dynamically if API key is provided
  let models: readonly string[] = FALLBACK_GOOGLE_MODELS;

  if (apiKey && !apiKey.startsWith("$")) {
    // Only try to fetch if it's a real API key (not an env var reference)
    const spinner = createSpinner();
    spinner.start("Fetching available models from Google API...");

    try {
      models = await fetchVideoCapableModels(apiKey);
      spinner.stop("Fetched available models");
    } catch {
      spinner.stop("Could not fetch models, using defaults");
    }
  }

  const model = await p.select({
    message: "Select default Google model:",
    options: models.map((m) => {
      const hint = getModelHint(m);
      return { value: m, label: m, hint };
    }),
  });

  if (isCancel(model)) {
    handleCancel();
  }

  return model as string;
}

/**
 * Get hint text for a model
 */
function getModelHint(model: string): string {
  // Gemini 3 models
  if (model.includes("gemini-3") && model.includes("pro")) {
    return "Latest - most powerful";
  }
  if (model.includes("gemini-3") && model.includes("flash")) {
    return "Latest - fast & efficient";
  }

  // Gemini 2.5 models
  if (model === "gemini-2.5-flash") {
    return "Recommended - fast & capable";
  }
  if (model === "gemini-2.5-pro") {
    return "Powerful reasoning";
  }
  if (model.includes("gemini-2.5-flash-preview")) {
    return "Preview - latest features";
  }

  // Gemini 2.0 models
  if (model === "gemini-2.0-flash") {
    return "Previous generation";
  }

  // Gemini 1.5 models
  if (model === "gemini-1.5-pro") {
    return "Up to 1hr video";
  }
  if (model === "gemini-1.5-flash") {
    return "Budget-friendly";
  }

  // Preview models
  if (model.includes("preview")) {
    return "Preview";
  }

  return "";
}

/**
 * Ask for default Kimi model
 */
export async function askKimiModel(): Promise<string> {
  const model = await p.select({
    message: "Select default Kimi model:",
    options: KIMI_MODELS.map((m) => {
      let hint = "";
      switch (m) {
        case "kimi-k2.5":
          hint = "Latest - multimodal agent";
          break;
        case "kimi-k2":
          hint = "Previous generation";
          break;
      }
      return { value: m, label: m, hint };
    }),
  });

  if (isCancel(model)) {
    handleCancel();
  }

  return model as string;
}

/**
 * Show intro banner
 */
export function showIntro(): void {
  p.intro(pc.bgCyan(pc.black(" mcp-video-analyser setup ")));
}

/**
 * Show outro with success message
 */
export function showOutro(configPath: string): void {
  p.outro(pc.green(`Configuration saved to ${configPath}`));
}

/**
 * Show a note
 */
export function showNote(message: string, title?: string): void {
  p.note(message, title);
}

/**
 * Show a spinner
 */
export function createSpinner(): ReturnType<typeof p.spinner> {
  return p.spinner();
}

/**
 * Log a message
 */
export function log(message: string): void {
  p.log.message(message);
}

/**
 * Log a success message
 */
export function logSuccess(message: string): void {
  p.log.success(message);
}

/**
 * Log a warning message
 */
export function logWarning(message: string): void {
  p.log.warn(message);
}

/**
 * Log an error message
 */
export function logError(message: string): void {
  p.log.error(message);
}
