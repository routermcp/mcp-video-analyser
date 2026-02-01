#!/usr/bin/env node
/**
 * CLI entry point for mcp-video-analyser
 */

import { Command } from "commander";
import type { ConfigScope } from "../types/index.js";
import { runServe } from "./commands/serve.js";
import { runSetup } from "./commands/setup.js";

const program = new Command();

program
  .name("mcp-video-analyser")
  .description("MCP server for video analysis using Google Gemini and Moonshot Kimi AI")
  .version("0.1.0");

// Setup command
program
  .command("setup")
  .description("Run the interactive setup wizard to configure providers")
  .option("-s, --scope <scope>", "Config scope: user (~/.config) or project (./.config)", undefined)
  .action(async (options: { scope?: string }) => {
    try {
      let scope: ConfigScope | undefined;

      if (options.scope) {
        if (options.scope !== "user" && options.scope !== "project") {
          console.error("Invalid scope. Use 'user' or 'project'.");
          process.exit(1);
        }
        scope = options.scope as ConfigScope;
      }

      await runSetup({ scope });
    } catch (error) {
      console.error("Setup failed:", error);
      process.exit(1);
    }
  });

// Serve command (also the default)
program
  .command("serve", { isDefault: true })
  .description("Start the MCP server (stdio mode)")
  .action(async () => {
    try {
      await runServe();
    } catch (error) {
      console.error("Server failed:", error);
      process.exit(1);
    }
  });

// Parse arguments
program.parse();
