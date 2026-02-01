/**
 * CLI prompts helpers using @clack/prompts
 */

import * as p from "@clack/prompts";
import pc from "picocolors";
import { GOOGLE_MODELS, KIMI_MODELS } from "../config/schema.js";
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
 */
export async function askApiKey(providerName: string): Promise<string> {
  const apiKey = await p.text({
    message: `Enter ${providerName} API Key (or env var like \${GOOGLE_API_KEY}):`,
    // biome-ignore lint/suspicious/noTemplateCurlyInString: intentional placeholder showing env var syntax
    placeholder: "${GOOGLE_API_KEY}",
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
 */
export async function askGoogleModel(): Promise<string> {
  const model = await p.select({
    message: "Select default Google model:",
    options: GOOGLE_MODELS.map((m) => {
      let hint = "";
      switch (m) {
        case "gemini-2.5-flash":
          hint = "Recommended - fast & capable";
          break;
        case "gemini-2.5-pro":
          hint = "Most powerful";
          break;
        case "gemini-2.0-flash":
          hint = "Previous generation";
          break;
        case "gemini-1.5-pro":
          hint = "Up to 1hr video";
          break;
        case "gemini-1.5-flash":
          hint = "Budget-friendly";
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
