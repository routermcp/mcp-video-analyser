/**
 * Dynamic model fetching for Google Gemini
 *
 * Fetches available models from the Google API and filters for video-capable models.
 * Falls back to hardcoded defaults if the API is unavailable.
 */

import { GoogleGenAI } from "@google/genai";

/**
 * Fallback models that are known to support video input.
 * Used when API is unavailable or API key is not configured.
 */
export const FALLBACK_GOOGLE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
  "gemini-1.5-flash",
] as const;

/**
 * Model name patterns that are known to support video input.
 * We filter API results to only include models matching these patterns.
 */
const VIDEO_CAPABLE_PATTERNS = [
  /^gemini-3/, // Gemini 3.x models
  /^gemini-2\.5/, // Gemini 2.5 models
  /^gemini-2\.0/, // Gemini 2.0 models
  /^gemini-1\.5/, // Gemini 1.5 models
];

/**
 * Patterns to exclude from video-capable models
 */
const EXCLUDE_PATTERNS = [
  /embedding/i, // Embedding models
  /text-only/i, // Text-only variants
  /tts/i, // Text-to-speech models
  /image/i, // Image generation models (e.g., gemini-2.5-flash-image, gemini-3-pro-image-preview)
  /audio/i, // Audio-only models
  /live/i, // Live API models (different use case)
  /lite/i, // Lite models (may have limited capabilities)
  /computer-use/i, // Computer use models (specialized for UI automation)
  /preview.*preview/i, // Double preview (experimental)
  /exp-/i, // Experimental models
  /-\d{3}$/, // Version suffixes like -001, -002 (prefer base model names)
];

/**
 * Cache for fetched models to avoid repeated API calls
 */
let cachedModels: string[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Check if a model name indicates video capability
 */
function isVideoCable(modelName: string): boolean {
  // Check if it matches any video-capable pattern
  const matchesVideoPattern = VIDEO_CAPABLE_PATTERNS.some((pattern) => pattern.test(modelName));

  if (!matchesVideoPattern) {
    return false;
  }

  // Check if it should be excluded
  const shouldExclude = EXCLUDE_PATTERNS.some((pattern) => pattern.test(modelName));

  return !shouldExclude;
}

/**
 * Extract clean model name from full model path
 * e.g., "models/gemini-2.5-flash" -> "gemini-2.5-flash"
 */
function extractModelName(fullName: string): string {
  return fullName.replace(/^models\//, "");
}

/**
 * Fetch video-capable models from the Google API
 *
 * @param apiKey - Google API key
 * @param forceRefresh - Force refresh the cache
 * @returns Array of model names that support video input
 */
export async function fetchVideoCapableModels(
  apiKey: string,
  forceRefresh = false,
): Promise<string[]> {
  // Return cached models if still valid
  const now = Date.now();
  if (!forceRefresh && cachedModels && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedModels;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.list();

    const videoModels: string[] = [];

    // Iterate through all models
    for await (const model of response) {
      if (!model.name) {
        continue;
      }

      const modelName = extractModelName(model.name);

      if (isVideoCable(modelName)) {
        videoModels.push(modelName);
      }
    }

    // Sort models: newest first (higher version numbers first)
    videoModels.sort((a, b) => {
      // Extract version numbers for comparison
      const versionA = a.match(/(\d+)\.(\d+)/);
      const versionB = b.match(/(\d+)\.(\d+)/);

      if (versionA && versionB) {
        const majorA = Number.parseInt(versionA[1], 10);
        const majorB = Number.parseInt(versionB[1], 10);
        if (majorA !== majorB) {
          return majorB - majorA;
        }

        const minorA = Number.parseInt(versionA[2], 10);
        const minorB = Number.parseInt(versionB[2], 10);
        if (minorA !== minorB) {
          return minorB - minorA;
        }
      }

      // Pro before Flash for same version
      const isProA = a.includes("-pro");
      const isProB = b.includes("-pro");
      if (isProA && !isProB) {
        return -1;
      }
      if (!isProA && isProB) {
        return 1;
      }

      return a.localeCompare(b);
    });

    // Update cache
    cachedModels = videoModels;
    cacheTimestamp = now;

    return videoModels.length > 0 ? videoModels : [...FALLBACK_GOOGLE_MODELS];
  } catch (error) {
    console.error("Failed to fetch models from Google API:", error);
    // Return cached models if available, otherwise fallback
    return cachedModels || [...FALLBACK_GOOGLE_MODELS];
  }
}

/**
 * Get video-capable models synchronously (from cache or fallback)
 *
 * This is useful when you need models synchronously and can't await.
 * Will return fallback models if cache is empty.
 */
export function getVideoCapableModelsSync(): readonly string[] {
  if (cachedModels && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedModels;
  }
  return FALLBACK_GOOGLE_MODELS;
}

/**
 * Clear the models cache
 */
export function clearModelsCache(): void {
  cachedModels = null;
  cacheTimestamp = 0;
}

/**
 * Check if a specific model supports video
 */
export function isVideoCapableModel(modelName: string): boolean {
  // If we have cached models, check against them
  if (cachedModels) {
    return cachedModels.includes(modelName);
  }

  // Otherwise, use pattern matching
  return isVideoCable(modelName);
}
