/**
 * Config path resolution utilities
 */

import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import type { ConfigScope } from "../types/index.js";

export const CONFIG_DIR_NAME = "mcp-video-analyser";
export const CONFIG_FILE_NAME = "config.jsonc";

/**
 * Get the user-scope config directory path
 * ~/.config/mcp-video-analyser/
 */
export function getUserConfigDir(): string {
  const home = homedir();

  // Use XDG_CONFIG_HOME if set, otherwise default to ~/.config
  const configBase = process.env.XDG_CONFIG_HOME || join(home, ".config");

  return join(configBase, CONFIG_DIR_NAME);
}

/**
 * Get the project-scope config directory path
 * ./.config/mcp-video-analyser/
 */
export function getProjectConfigDir(): string {
  return join(process.cwd(), ".config", CONFIG_DIR_NAME);
}

/**
 * Get the config file path for a given scope
 */
export function getConfigPath(scope: ConfigScope): string {
  const dir = scope === "user" ? getUserConfigDir() : getProjectConfigDir();
  return join(dir, CONFIG_FILE_NAME);
}

/**
 * Get the config directory for a given scope
 */
export function getConfigDir(scope: ConfigScope): string {
  return scope === "user" ? getUserConfigDir() : getProjectConfigDir();
}

/**
 * Detect which config scope is currently active
 * Priority: project > user
 * Returns null if no config exists
 */
export function detectConfigScope(): ConfigScope | null {
  const projectPath = getConfigPath("project");
  if (existsSync(projectPath)) {
    return "project";
  }

  const userPath = getConfigPath("user");
  if (existsSync(userPath)) {
    return "user";
  }

  return null;
}

/**
 * Get the active config file path (auto-detect scope)
 * Returns null if no config exists
 */
export function getActiveConfigPath(): string | null {
  const scope = detectConfigScope();
  if (!scope) {
    return null;
  }
  return getConfigPath(scope);
}

/**
 * Resolve a path that might be relative or absolute
 */
export function resolvePath(filePath: string): string {
  if (filePath.startsWith("~")) {
    return join(homedir(), filePath.slice(1));
  }
  return resolve(filePath);
}
