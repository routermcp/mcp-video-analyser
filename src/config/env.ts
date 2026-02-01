/**
 * Environment variable resolver with fallback support
 *
 * Supported formats:
 * - "plain-text-value"           -> Returns as-is
 * - "$ENV_VAR"                   -> Direct env reference
 * - "${ENV_VAR}"                 -> Curly brace syntax
 * - "${ENV_VAR:default_value}"   -> With fallback default
 */

// Regex patterns for env variable references
const DIRECT_ENV_PATTERN = /^\$([A-Z_][A-Z0-9_]*)$/i;
const CURLY_ENV_PATTERN = /^\$\{([A-Z_][A-Z0-9_]*)\}$/i;
const CURLY_ENV_WITH_FALLBACK_PATTERN = /^\$\{([A-Z_][A-Z0-9_]*):(.*)?\}$/i;

export interface ResolvedValue {
  value: string;
  source: "literal" | "env" | "env_fallback";
  envVar?: string;
}

/**
 * Resolve a value that might contain environment variable references
 */
export function resolveEnvValue(input: string): ResolvedValue {
  // Check for direct env reference: $ENV_VAR
  const directMatch = input.match(DIRECT_ENV_PATTERN);
  if (directMatch) {
    const envVar = directMatch[1];
    const envValue = process.env[envVar];

    if (envValue !== undefined) {
      return {
        value: envValue,
        source: "env",
        envVar,
      };
    }

    // Return empty string if env var not found (no fallback)
    return {
      value: "",
      source: "env",
      envVar,
    };
  }

  // Check for curly brace syntax: ${ENV_VAR}
  const curlyMatch = input.match(CURLY_ENV_PATTERN);
  if (curlyMatch) {
    const envVar = curlyMatch[1];
    const envValue = process.env[envVar];

    if (envValue !== undefined) {
      return {
        value: envValue,
        source: "env",
        envVar,
      };
    }

    // Return empty string if env var not found (no fallback)
    return {
      value: "",
      source: "env",
      envVar,
    };
  }

  // Check for curly brace with fallback: ${ENV_VAR:default}
  const fallbackMatch = input.match(CURLY_ENV_WITH_FALLBACK_PATTERN);
  if (fallbackMatch) {
    const envVar = fallbackMatch[1];
    const fallbackValue = fallbackMatch[2] ?? "";
    const envValue = process.env[envVar];

    if (envValue !== undefined) {
      return {
        value: envValue,
        source: "env",
        envVar,
      };
    }

    return {
      value: fallbackValue,
      source: "env_fallback",
      envVar,
    };
  }

  // No env variable pattern found, return as literal
  return {
    value: input,
    source: "literal",
  };
}

/**
 * Simple helper to just get the resolved value string
 */
export function resolveEnv(input: string): string {
  return resolveEnvValue(input).value;
}

/**
 * Check if a string contains an environment variable reference
 */
export function isEnvReference(input: string): boolean {
  return (
    DIRECT_ENV_PATTERN.test(input) ||
    CURLY_ENV_PATTERN.test(input) ||
    CURLY_ENV_WITH_FALLBACK_PATTERN.test(input)
  );
}

/**
 * Mask a value for safe display (hide API keys)
 */
export function maskValue(value: string, visibleChars = 4): string {
  if (value.length <= visibleChars * 2) {
    return "****";
  }

  const start = value.slice(0, visibleChars);
  const end = value.slice(-visibleChars);
  return `${start}****${end}`;
}

/**
 * Get a display-safe version of a config value
 * Shows env var reference or masked literal value
 */
export function getSafeDisplayValue(input: string): string {
  if (isEnvReference(input)) {
    return input; // Show the reference itself, e.g., "${GOOGLE_API_KEY}"
  }

  // It's a literal value, mask it
  return maskValue(input);
}
