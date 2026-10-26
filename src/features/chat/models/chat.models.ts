
/**
 * ============================================================================
 * Chat Models
 * ============================================================================
 *
 * Purpose
 * -------
 * Defines request and response models for the AI Chat feature.
 *
 * ============================================================================
 */

/**
 * Request payload accepted by the Node.js chat API.
 */
export interface ChatRequest {
  /** User's message; the backend accepts 1–2000 characters. */
  message: string;
}

/**
 * Chat result returned by the FastAPI microservice through Node.js.
 */
export interface ChatNavigation {
  /** Human-readable label for the button, e.g. "Open Tenants". */
  label: string;
  /** In-app route selected from the backend's role-specific allow-list. */
  path: string;
}

export interface ChatResult {
  /** Generated response or fixed app-scope/policy response. */
  message: string;
  /** "ollama" for model output; "policy" for deterministic responses. */
  provider: string;
  /** Optional app destination selected by the backend. */
  navigation: ChatNavigation | null;
}

/**
 * Standard API envelope returned by the Node.js backend.
 */
export interface ChatResponse {
  success: boolean;
  message: string;
  data: ChatResult;
  meta: Record<string, unknown>;
}
