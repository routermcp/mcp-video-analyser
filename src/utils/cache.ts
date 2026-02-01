/**
 * Video analysis cache utility
 *
 * Stores video analysis results locally to avoid redundant API calls.
 * Cache location: ~/.config/mcp-video-analyser/.analysis/
 */

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { getUserConfigDir } from "../config/paths.js";

const CACHE_DIR_NAME = ".analysis";

/**
 * Cached analysis result structure
 */
export interface CachedAnalysis {
  /** Original video file path */
  filePath: string;
  /** File size in bytes at time of analysis */
  fileSize: number;
  /** File modification time at time of analysis */
  fileMtime: number;
  /** Provider used for analysis */
  provider: string;
  /** Model used for analysis */
  model: string;
  /** The prompt used for analysis */
  prompt: string;
  /** Analysis result text */
  result: string;
  /** Timestamp when analysis was performed */
  analyzedAt: string;
  /** Token usage if available */
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

/**
 * Get the cache directory path
 */
export function getCacheDir(): string {
  return join(getUserConfigDir(), CACHE_DIR_NAME);
}

/**
 * Ensure the cache directory exists
 */
export function ensureCacheDir(): void {
  const cacheDir = getCacheDir();
  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true });
  }
}

/**
 * Generate a cache key from file path and prompt
 * Uses file path + prompt hash to create unique cache entries
 */
export function generateCacheKey(filePath: string, prompt: string): string {
  // Normalize the file path (replace path separators with dashes)
  const normalizedPath = filePath
    .replace(/^\//, "") // Remove leading slash
    .replace(/\//g, "-") // Replace all slashes with dashes
    .replace(/\\/g, "-") // Replace backslashes (Windows) with dashes
    .replace(/:/g, "-"); // Replace colons (Windows drive letters) with dashes

  // Create a short hash of the prompt to differentiate same-video different-prompt analyses
  const promptHash = createHash("md5").update(prompt).digest("hex").slice(0, 8);

  return `${normalizedPath}_${promptHash}.json`;
}

/**
 * Get the cache file path for a given video and prompt
 */
export function getCacheFilePath(filePath: string, prompt: string): string {
  const cacheKey = generateCacheKey(filePath, prompt);
  return join(getCacheDir(), cacheKey);
}

/**
 * Check if a cached analysis exists and is still valid
 * Cache is invalid if the source file has been modified
 */
export function getCachedAnalysis(filePath: string, prompt: string): CachedAnalysis | null {
  const cacheFilePath = getCacheFilePath(filePath, prompt);

  if (!existsSync(cacheFilePath)) {
    return null;
  }

  try {
    const content = readFileSync(cacheFilePath, "utf-8");
    const cached = JSON.parse(content) as CachedAnalysis;

    // Verify the source file still exists
    if (!existsSync(filePath)) {
      // Source file deleted, remove stale cache
      unlinkSync(cacheFilePath);
      return null;
    }

    // Check if source file has been modified
    const stats = statSync(filePath);
    if (stats.size !== cached.fileSize || stats.mtimeMs !== cached.fileMtime) {
      // File has changed, cache is stale
      unlinkSync(cacheFilePath);
      return null;
    }

    return cached;
  } catch {
    // Invalid cache file, remove it
    try {
      unlinkSync(cacheFilePath);
    } catch {
      // Ignore cleanup errors
    }
    return null;
  }
}

/**
 * Save analysis result to cache
 */
export function saveAnalysisToCache(
  filePath: string,
  prompt: string,
  result: string,
  provider: string,
  model: string,
  usage?: { inputTokens?: number; outputTokens?: number },
): void {
  ensureCacheDir();

  const stats = statSync(filePath);

  const cached: CachedAnalysis = {
    filePath,
    fileSize: stats.size,
    fileMtime: stats.mtimeMs,
    provider,
    model,
    prompt,
    result,
    analyzedAt: new Date().toISOString(),
    usage,
  };

  const cacheFilePath = getCacheFilePath(filePath, prompt);
  writeFileSync(cacheFilePath, JSON.stringify(cached, null, 2), "utf-8");
}

/**
 * List all cached analyses
 */
export function listCachedAnalyses(): CachedAnalysis[] {
  const cacheDir = getCacheDir();

  if (!existsSync(cacheDir)) {
    return [];
  }

  const files = readdirSync(cacheDir).filter((f) => f.endsWith(".json"));
  const analyses: CachedAnalysis[] = [];

  for (const file of files) {
    try {
      const content = readFileSync(join(cacheDir, file), "utf-8");
      const cached = JSON.parse(content) as CachedAnalysis;
      analyses.push(cached);
    } catch {
      // Skip invalid cache files
    }
  }

  return analyses;
}

/**
 * Clear cache for a specific video file (all prompts)
 */
export function clearCacheForVideo(filePath: string): number {
  const cacheDir = getCacheDir();

  if (!existsSync(cacheDir)) {
    return 0;
  }

  // Normalize the path to match cache key prefix
  const normalizedPath = filePath
    .replace(/^\//, "")
    .replace(/\//g, "-")
    .replace(/\\/g, "-")
    .replace(/:/g, "-");

  const files = readdirSync(cacheDir).filter((f) => f.startsWith(normalizedPath));
  let cleared = 0;

  for (const file of files) {
    try {
      unlinkSync(join(cacheDir, file));
      cleared++;
    } catch {
      // Ignore deletion errors
    }
  }

  return cleared;
}

/**
 * Clear all cached analyses
 */
export function clearAllCache(): number {
  const cacheDir = getCacheDir();

  if (!existsSync(cacheDir)) {
    return 0;
  }

  const files = readdirSync(cacheDir).filter((f) => f.endsWith(".json"));
  let cleared = 0;

  for (const file of files) {
    try {
      unlinkSync(join(cacheDir, file));
      cleared++;
    } catch {
      // Ignore deletion errors
    }
  }

  return cleared;
}

/**
 * Get cache statistics
 */
export function getCacheStats(): {
  totalEntries: number;
  totalSizeBytes: number;
  cacheDir: string;
} {
  const cacheDir = getCacheDir();

  if (!existsSync(cacheDir)) {
    return { totalEntries: 0, totalSizeBytes: 0, cacheDir };
  }

  const files = readdirSync(cacheDir).filter((f) => f.endsWith(".json"));
  let totalSize = 0;

  for (const file of files) {
    try {
      const stats = statSync(join(cacheDir, file));
      totalSize += stats.size;
    } catch {
      // Skip inaccessible files
    }
  }

  return {
    totalEntries: files.length,
    totalSizeBytes: totalSize,
    cacheDir,
  };
}
