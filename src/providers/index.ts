/**
 * Provider registry and factory
 */

import { loadConfig } from "../config/index.js";
import type { ProviderInfo, ProviderName } from "../types/index.js";
import { createGoogleProvider } from "./google/index.js";
import { createKimiProvider } from "./kimi/index.js";
import type { ProviderFactory, VideoProvider } from "./types.js";

/**
 * Provider registry
 * Manages available providers and provides factory methods
 */
class ProviderRegistry {
  private factories = new Map<ProviderName, ProviderFactory>();
  private instances = new Map<ProviderName, VideoProvider>();

  constructor() {
    // Register built-in providers
    this.register("google", createGoogleProvider);
    this.register("kimi", createKimiProvider);
  }

  /**
   * Register a provider factory
   */
  register(name: ProviderName, factory: ProviderFactory): void {
    this.factories.set(name, factory);
  }

  /**
   * Get a provider instance by name
   * Creates a new instance if not already cached
   */
  get(name: ProviderName): VideoProvider | undefined {
    // Check cache first
    if (this.instances.has(name)) {
      return this.instances.get(name);
    }

    // Create new instance if factory exists
    const factory = this.factories.get(name);
    if (!factory) {
      return undefined;
    }

    const instance = factory();
    this.instances.set(name, instance);
    return instance;
  }

  /**
   * Get the default provider based on config
   */
  getDefault(): VideoProvider | undefined {
    const config = loadConfig();
    if (!config) {
      return undefined;
    }

    return this.get(config.defaultProvider);
  }

  /**
   * Get a provider that is configured and enabled
   */
  getConfigured(name?: ProviderName): VideoProvider | undefined {
    // If specific provider requested
    if (name) {
      const provider = this.get(name);
      if (provider?.isConfigured()) {
        return provider;
      }
      return undefined;
    }

    // Try default provider first
    const defaultProvider = this.getDefault();
    if (defaultProvider?.isConfigured()) {
      return defaultProvider;
    }

    // Fallback: try any configured provider
    for (const providerName of this.factories.keys()) {
      const provider = this.get(providerName);
      if (provider?.isConfigured()) {
        return provider;
      }
    }

    return undefined;
  }

  /**
   * List all registered providers
   */
  list(): VideoProvider[] {
    const providers: VideoProvider[] = [];

    for (const name of this.factories.keys()) {
      const provider = this.get(name);
      if (provider) {
        providers.push(provider);
      }
    }

    return providers;
  }

  /**
   * List all configured (enabled with API key) providers
   */
  listConfigured(): VideoProvider[] {
    return this.list().filter((p) => p.isConfigured());
  }

  /**
   * Get provider info for all providers
   */
  getProviderInfo(): ProviderInfo[] {
    const config = loadConfig();

    return this.list().map((provider) => {
      const providerConfig = config?.providers[provider.name];

      return {
        name: provider.name,
        displayName: provider.displayName,
        enabled: providerConfig?.enabled ?? false,
        configured: provider.isConfigured(),
        models: provider.models,
      };
    });
  }

  /**
   * Get provider info with dynamic model fetching
   * This fetches models from APIs when available
   */
  async getProviderInfoAsync(): Promise<ProviderInfo[]> {
    const config = loadConfig();
    const providers = this.list();

    const infos = await Promise.all(
      providers.map(async (provider) => {
        const providerConfig = config?.providers[provider.name];

        // Use dynamic fetching if available, otherwise fall back to static list
        let models: readonly string[];
        if (provider.fetchModels && provider.isConfigured()) {
          try {
            models = await provider.fetchModels();
          } catch {
            models = provider.models;
          }
        } else {
          models = provider.models;
        }

        return {
          name: provider.name,
          displayName: provider.displayName,
          enabled: providerConfig?.enabled ?? false,
          configured: provider.isConfigured(),
          models,
        };
      }),
    );

    return infos;
  }

  /**
   * Check if any provider is configured
   */
  hasConfiguredProvider(): boolean {
    return this.listConfigured().length > 0;
  }

  /**
   * Clear cached instances (useful for testing or config reload)
   */
  clearCache(): void {
    this.instances.clear();
  }
}

// Singleton registry instance
export const providerRegistry = new ProviderRegistry();

// Re-export types
export type { ProviderFactory, VideoProvider } from "./types.js";
