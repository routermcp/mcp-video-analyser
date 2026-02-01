/**
 * Serve command - start the MCP server
 */

import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Start the MCP server (stdio mode)
 * This spawns the main index.ts as a child process
 */
export async function runServe(): Promise<void> {
  // Get the path to the main server entry point
  const currentFile = fileURLToPath(import.meta.url);
  const serverPath = resolve(currentFile, "../../../index.js");

  // Spawn the server process
  const child = spawn(process.execPath, [serverPath], {
    stdio: "inherit",
    env: process.env,
  });

  child.on("error", (error) => {
    console.error("Failed to start MCP server:", error);
    process.exit(1);
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}
