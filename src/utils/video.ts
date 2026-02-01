/**
 * Video file validation utilities
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import type { VideoConfig, VideoValidationResult } from "../types/index.js";

/**
 * Magic bytes (file signatures) for video formats
 */
const VIDEO_SIGNATURES: Record<string, { offset: number; bytes: number[]; mask?: number[] }[]> = {
  mp4: [
    // ftyp box at offset 4 (most common)
    { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] }, // "ftyp"
  ],
  mov: [
    // ftyp with qt brand or moov atom
    { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] }, // "ftyp"
    { offset: 4, bytes: [0x6d, 0x6f, 0x6f, 0x76] }, // "moov"
  ],
  webm: [
    // EBML header
    { offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  ],
  mkv: [
    // EBML header (same as webm)
    { offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  ],
  avi: [
    // RIFF....AVI
    { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }, // "RIFF"
  ],
};

/**
 * MIME types for video formats
 */
const VIDEO_MIME_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
};

/**
 * Get the MIME type for a video file based on extension
 */
export function getVideoMimeType(filePath: string): string | null {
  const ext = extname(filePath).toLowerCase().slice(1);
  return VIDEO_MIME_TYPES[ext] ?? null;
}

/**
 * Check if file extension is a supported video format
 */
export function isSupportedFormat(filePath: string, supportedFormats: string[]): boolean {
  const ext = extname(filePath).toLowerCase().slice(1);
  return supportedFormats.includes(ext);
}

/**
 * Verify file magic bytes match expected video format
 */
export function verifyMagicBytes(filePath: string): { valid: boolean; detectedFormat?: string } {
  try {
    // Read first 12 bytes (enough for most signatures)
    const fd = readFileSync(filePath);
    const header = fd.subarray(0, 12);

    for (const [format, signatures] of Object.entries(VIDEO_SIGNATURES)) {
      for (const sig of signatures) {
        if (header.length < sig.offset + sig.bytes.length) {
          continue;
        }

        let matches = true;
        for (let i = 0; i < sig.bytes.length; i++) {
          const byte = header[sig.offset + i];
          const expected = sig.bytes[i];
          const mask = sig.mask?.[i] ?? 0xff;

          if ((byte & mask) !== (expected & mask)) {
            matches = false;
            break;
          }
        }

        if (matches) {
          return { valid: true, detectedFormat: format };
        }
      }
    }

    // Special case: check for AVI format (RIFF....AVI)
    if (header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46) {
      // Check for "AVI " at offset 8
      if (header[8] === 0x41 && header[9] === 0x56 && header[10] === 0x49 && header[11] === 0x20) {
        return { valid: true, detectedFormat: "avi" };
      }
    }

    return { valid: false };
  } catch (_error) {
    return { valid: false };
  }
}

/**
 * Get file size in bytes
 */
export function getFileSize(filePath: string): number {
  const stats = statSync(filePath);
  return stats.size;
}

/**
 * Convert bytes to megabytes
 */
export function bytesToMB(bytes: number): number {
  return bytes / (1024 * 1024);
}

/**
 * Validate a video file against configuration
 */
export function validateVideoFile(filePath: string, config: VideoConfig): VideoValidationResult {
  // Check if file exists
  if (!existsSync(filePath)) {
    return {
      valid: false,
      error: `File not found: ${filePath}`,
    };
  }

  // Check file size
  const sizeBytes = getFileSize(filePath);
  const sizeMB = bytesToMB(sizeBytes);

  if (sizeMB > config.maxSizeMB) {
    return {
      valid: false,
      error: `File size (${sizeMB.toFixed(2)} MB) exceeds maximum allowed (${config.maxSizeMB} MB)`,
      sizeBytes,
      sizeMB,
    };
  }

  // Check file extension
  if (!isSupportedFormat(filePath, config.supportedFormats)) {
    const ext = extname(filePath).slice(1);
    return {
      valid: false,
      error: `Unsupported format: .${ext}. Supported formats: ${config.supportedFormats.join(", ")}`,
      sizeBytes,
      sizeMB,
    };
  }

  // Verify magic bytes
  const magicCheck = verifyMagicBytes(filePath);
  if (!magicCheck.valid) {
    return {
      valid: false,
      error: "File does not appear to be a valid video file (magic bytes verification failed)",
      sizeBytes,
      sizeMB,
    };
  }

  // Get MIME type
  const mimeType = getVideoMimeType(filePath);
  if (!mimeType) {
    return {
      valid: false,
      error: "Could not determine MIME type for video file",
      sizeBytes,
      sizeMB,
    };
  }

  return {
    valid: true,
    mimeType,
    sizeBytes,
    sizeMB,
  };
}

/**
 * Read file and convert to base64 data URL
 */
export function fileToBase64DataUrl(filePath: string): string {
  const mimeType = getVideoMimeType(filePath);
  if (!mimeType) {
    throw new Error(`Cannot determine MIME type for: ${filePath}`);
  }

  const buffer = readFileSync(filePath);
  const base64 = buffer.toString("base64");

  return `data:${mimeType};base64,${base64}`;
}

/**
 * Read file as buffer
 */
export function readVideoFile(filePath: string): Buffer {
  return readFileSync(filePath);
}
