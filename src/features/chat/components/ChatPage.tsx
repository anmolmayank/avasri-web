
/**
 * ============================================================================
 * Chat Page
 * ============================================================================
 *
 * Purpose
 * -------
 * Provides the conversation interface for the local AI chatbot.
 *
 * Responsibilities
 * ----------------
 * - Display conversation history.
 * - Submit messages through RTK Query.
 * - Immediately add user messages to the conversation.
 * - Show loading and error states.
 * - Validate user input.
 * - Support standalone and floating-widget layouts.
 *
 * Learning Notes
 * --------------
 * - User messages are committed to component state immediately.
 * - RTK Query manages the API request lifecycle.
 * - The detached async helper is explicitly marked with `void`, and catches
 *   request errors internally so no rejected Promise is left unhandled.
 *
 * Architecture
 * ------------
 * React 19 → RTK Query → Node.js → FastAPI → Ollama
 *
 * ============================================================================
 */

import {
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import { useNavigate } from "react-router-dom";

import { useSendChatMessageMutation } from "../api";

/**
 * ============================================================================
 * Constants
 * ============================================================================
 */

/** Maximum message length accepted by the backend. */
const MAX_MESSAGE_LENGTH = 2000;

/**
 * ============================================================================
 * Types
 * ============================================================================
 */

/**
 * Represents one message in the conversation.
 */
interface ChatMessage {
  /** Unique identifier for React rendering. */
  id: string;

  /** Identifies the sender of the message. */
  role: "user" | "assistant";

  /** Message content. */
  content: string;
  /** Optional safe in-app destination returned by the backend. */
  navigation?: { label: string; path: string } | null;
}


/**
 * ============================================================================
 * Chat Page Props
 * ============================================================================
 */
interface ChatPageProps {
  /** Called after a suggested destination is opened from the floating widget. */
  readonly onNavigate?: () => void;

  /**
   * Enables a flexible layout when rendered inside the floating AI chat widget.
   *
   * When enabled:
   * - The component fills the available container height.
   * - The standalone header is hidden.
   * - The outer card has no additional shadow or rounded corners.
   */
  readonly compact?: boolean;
}

/**
 * ============================================================================
 * Error Utilities
 * ============================================================================
 */

/**
 * Extracts a readable message from an RTK Query error.
 *
 * Falls back to a general error message when the response does not contain
 * a usable message.
 */
function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;

    if (typeof data === "object" && data !== null && "message" in data) {
      if (typeof data.message === "string") {
        return data.message;
      }
    }
  }

  return (
    "Unable to generate a response. Please check that the backend " +
    "and Ollama are running, then try again."
  );
}

/**
 * ============================================================================
 * Local AI Chat Page
 * ============================================================================
 */
export default function ChatPage({
  compact = false,
  onNavigate,
}: ChatPageProps) {
  /**
   * ------------------------------------------------------------------------
   * Input State
   * ------------------------------------------------------------------------
   */

  /** Current message entered by the user. */
  const [input, setInput] = useState("");

  /**
   * ------------------------------------------------------------------------
   * Conversation State
   * ------------------------------------------------------------------------
   */

  /** Confirmed conversation history for the current component session. */
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm Avasri Assistant. I can guide you around Avasri, explain the pages available to your role, and help with tenant, rental agreement, and maintenance workflows. What would you like to do?",
    },
  ]);

  /**
   * The messages state is the source of truth for the visible conversation.
   * We append the user's message immediately, so useOptimistic is not needed.
   */
  const displayMessages = messages;

  /**
   * ------------------------------------------------------------------------
   * Error State
   * ------------------------------------------------------------------------
   */

  /** Error displayed when a request fails. */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * ------------------------------------------------------------------------
   * API State
   * ------------------------------------------------------------------------
   */

  /** RTK Query mutation for the Node.js chat endpoint. */
  const [sendChatMessage, { isLoading }] = useSendChatMessageMutation();
  const navigate = useNavigate();

  /**
   * Sends a message to the backend and appends the assistant reply.
   *
   * This helper owns its error handling. Because the UI event handler should
   * remain synchronous, its caller uses `void sendAssistantReply(message)` to
   * explicitly mark the intentionally non-awaited Promise. The try/catch here
   * ensures failures are converted into UI error state instead of escaping as
   * unhandled Promise rejections.
   */
  const sendAssistantReply = async (message: string): Promise<void> => {
    try {
      const response = await sendChatMessage({ message }).unwrap();

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.data.message,
        navigation: response.data.navigation,
      };

      setMessages((previousMessages) => [
        ...previousMessages,
        assistantMessage,
      ]);
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  /**
   * Validates input, clears the composer, commits the user's message, and
   * starts the API request. The user's message appears immediately while the
   * assistant response is being generated.
   */
  const submitMessage = (): void => {
    const message = input.trim();

    // Ignore empty messages and duplicate submissions.
    if (!message || isLoading) {
      return;
    }

    // Validate the message before sending the request.
    if (message.length > MAX_MESSAGE_LENGTH) {
      setErrorMessage(
        `Your message must not exceed ${MAX_MESSAGE_LENGTH} characters.`,
      );
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };

    // Clear the composer and any previous error.
    setInput("");
    setErrorMessage(null);

    // Commit the user message immediately so it stays visible during the API call.
    setMessages((previousMessages) => [...previousMessages, userMessage]);

    // Intentional fire-and-forget: sendAssistantReply catches request failures.
    void sendAssistantReply(message);
  };

  /**
   * ------------------------------------------------------------------------
   * Form Submission
   * ------------------------------------------------------------------------
   *
   * Uses the inferred form event type rather than explicitly referencing
   * the deprecated FormEvent type.
   */
  const handleSubmit: NonNullable<
    ComponentProps<"form">["onSubmit"]
  > = (event) => {
    event.preventDefault();
    submitMessage();
  };

  /**
   * ------------------------------------------------------------------------
   * Keyboard Interaction
   * ------------------------------------------------------------------------
   *
   * Enter submits the message.
   * Shift + Enter inserts a newline.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.closest("form")?.requestSubmit();
    }
  };

  /**
   * ==========================================================================
   * Render
   * ==========================================================================
   */
  return (
    <Paper
      elevation={compact ? 0 : 2}
      sx={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        maxWidth: compact ? "none" : 1000,
        height: compact ? "100%" : "min(80vh, 800px)",
        minHeight: 0,
        flex: compact ? 1 : "initial",
        mx: compact ? 0 : "auto",
        overflow: "hidden",
        borderRadius: compact ? 0 : 3,
        boxShadow: compact ? "none" : undefined,
      }}
    >
      {/* ==================================================================
          Standalone Chat Header
          ================================================================== */}
      {!compact && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 2,
            p: 2,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Avatar sx={{ bgcolor: "primary.main" }}>
            <SmartToyOutlinedIcon />
          </Avatar>

          <Box>
            <Typography variant="h6">Avasri Assistant</Typography>

            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              Help with Avasri pages and workflows only
            </Typography>
          </Box>
        </Box>
      )}

      {/* ==================================================================
          Conversation History
          ================================================================== */}
      <Box
        role="log"
        aria-live="polite"
        aria-label="Chat conversation"
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          p: { xs: 2, sm: 3 },
          bgcolor: "background.default",
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {displayMessages.map((message) => {
            const isUser = message.role === "user";
            const navigation = message.navigation;

            return (
              <Box
                key={message.id}
                sx={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "flex-start",
                  justifyContent: isUser ? "flex-end" : "flex-start",
                  gap: 1,
                }}
              >
                {/* Assistant Avatar */}
                {!isUser && (
                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: "primary.main",
                      flexShrink: 0,
                    }}
                  >
                    <SmartToyOutlinedIcon fontSize="small" />
                  </Avatar>
                )}

                {/* Message Bubble */}
                <Paper
                  elevation={0}
                  sx={{
                    maxWidth: "80%",
                    minWidth: 0,
                    px: 2,
                    py: 1.5,
                    borderRadius: 2,
                    bgcolor: isUser ? "primary.main" : "background.paper",
                    color: isUser
                      ? "primary.contrastText"
                      : "text.primary",
                    overflowWrap: "anywhere",
                  }}
                >
                  <Typography
                    variant="body1"
                    sx={{ whiteSpace: "pre-wrap" }}
                  >
                    {message.content}
                  </Typography>
                  {!isUser && navigation && (
                    <Button
                      size="small"
                      variant="outlined"
                      endIcon={<ArrowForwardOutlinedIcon />}
                      onClick={() => {
                        void navigate(navigation.path);
                        onNavigate?.();
                      }}
                      sx={{ mt: 1, textTransform: "none", maxWidth: "100%" }}
                    >
                      {navigation.label}
                    </Button>
                  )}
                </Paper>

                {/* User Avatar */}
                {isUser && (
                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: "secondary.main",
                      flexShrink: 0,
                    }}
                  >
                    <PersonOutlineOutlinedIcon fontSize="small" />
                  </Avatar>
                )}
              </Box>
            );
          })}

          {/* ==============================================================
              Loading Indicator
              ============================================================== */}
          {isLoading && (
            <Box
              role="status"
              aria-label="AI is generating a response"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <CircularProgress size={20} />

              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Generating response…
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* ==================================================================
          Request Error Feedback
          ================================================================== */}
      {errorMessage && (
        <Alert
          severity="error"
          onClose={() => setErrorMessage(null)}
          sx={{
            mx: 2,
            mt: 1,
            flexShrink: 0,
          }}
        >
          {errorMessage}
        </Alert>
      )}

      {/* ==================================================================
          Message Composer
          ================================================================== */}
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          p: 2,
          flexShrink: 0,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 1,
          }}
        >
          <TextField
            fullWidth
            multiline
            maxRows={4}
            label="Ask Avasri Assistant"
            placeholder="Ask about tenants, agreements, or maintenance…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            slotProps={{
              htmlInput: {
                maxLength: MAX_MESSAGE_LENGTH,
              },
            }}
            helperText={`${input.length}/${MAX_MESSAGE_LENGTH} characters · Enter to send`}
          />

          <Button
            type="submit"
            variant="contained"
            aria-label="Send message"
            disabled={isLoading || !input.trim()}
            sx={{
              minWidth: 48,
              width: 48,
              height: 48,
              flexShrink: 0,
              mb: 3,
            }}
          >
            {isLoading ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              <SendOutlinedIcon />
            )}
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}
