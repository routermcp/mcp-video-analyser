/**
 * Google Gemini File API helpers
 */

import type { GoogleGenAI } from "@google/genai";

/**
 * File processing states
 */
export type FileState = "PROCESSING" | "ACTIVE" | "FAILED";

/**
 * Wait for a file to finish processing
 * Polls the file status until it's ACTIVE or FAILED
 */
export async function waitForFileProcessing(
  ai: GoogleGenAI,
  fileName: string,
  options: {
    pollIntervalMs?: number;
    maxWaitMs?: number;
  } = {},
): Promise<void> {
  const { pollIntervalMs = 3000, maxWaitMs = 300000 } = options; // 5 min max by default

  const startTime = Date.now();

  while (true) {
    const file = await ai.files.get({ name: fileName });

    if (file.state === "ACTIVE") {
      return;
    }

    if (file.state === "FAILED") {
      throw new Error(`File processing failed: ${fileName}`);
    }

    // Check timeout
    if (Date.now() - startTime > maxWaitMs) {
      throw new Error(`Timeout waiting for file processing: ${fileName}`);
    }

    // Wait before next poll
    await sleep(pollIntervalMs);
  }
}

/**
 * Sleep for a given number of milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Get file info after upload
 */
export interface UploadedFileInfo {
  name: string;
  uri: string;
  mimeType: string;
  state: FileState;
}

/**
 * Extract file info from upload response
 */
export function extractFileInfo(file: {
  name?: string;
  uri?: string;
  mimeType?: string;
  state?: string;
}): UploadedFileInfo {
  if (!file.name || !file.uri || !file.mimeType) {
    throw new Error("Invalid file upload response: missing required fields");
  }

  return {
    name: file.name,
    uri: file.uri,
    mimeType: file.mimeType,
    state: (file.state as FileState) ?? "PROCESSING",
  };
}
