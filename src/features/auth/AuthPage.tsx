/**
 * ============================================================================
 * Authentication Page
 * ============================================================================
 *
 * Purpose
 * -------
 * Displays the application's authentication screen.
 *
 * Responsibilities
 * ----------------
 * - Display application branding.
 * - Display the authentication card.
 * - Allow users to switch between Login and Register modes.
 *
 * Learning Notes
 * --------------
 * This page is intentionally presentation-only.
 * Authentication logic will be implemented inside the individual forms.
 *
 * ============================================================================
 */

import { useState } from "react";

import { Box, Link, Paper, Stack, Typography } from "@mui/material";
import BrandMark from "@/shared/components/BrandMark";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";

/**
 * ============================================================================
 * Authentication Page
 * ============================================================================
 */
const AuthPage = () => {
  /**
   * ------------------------------------------------------------------------
   * Authentication Mode
   * ------------------------------------------------------------------------
   */
  const [isLoginMode, setIsLoginMode] = useState(true);

  /**
   * ------------------------------------------------------------------------
   * Render
   * ------------------------------------------------------------------------
   */
  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
      }}
    >
      {/* =================================================================
                Branding Section
            ================================================================= */}
      <Box
        sx={{
          display: {
            xs: "none",
            md: "flex",
          },
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
          background: "linear-gradient(145deg, #214B39 0%, #285C49 62%, #47765E 100%)",
          color: "common.white",
          p: 8,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ mb: 4, alignItems: "center" }}>
          <BrandMark size={52} />
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: -1.5, fontSize: 36 }}>
            Avasri
          </Typography>
            <Typography sx={{ color: "#D5E5D5", fontSize: 13 }}>From land to living.</Typography>
          </Box>
        </Stack>

        <Typography
          variant="h4"
          gutterBottom
          sx={{
            fontWeight: 750,
            maxWidth: 470,
            lineHeight: 1.2,
            letterSpacing: -0.8,
          }}
        >
          Your properties, thoughtfully managed.
        </Typography>

        <Typography sx={{ color: "#D5E5D5", maxWidth: 440, mb: 4, mt: 1, lineHeight: 1.8 }}>
          One calm, connected workspace for property owners and a simple, secure portal for tenants.
        </Typography>

        <Stack spacing={2}>
          <Typography sx={{ color: "#EAF3E8" }}>✓ Tenant and rental agreement management</Typography>
          <Typography sx={{ color: "#EAF3E8" }}>✓ Role-based owner and tenant experiences</Typography>
          <Typography sx={{ color: "#EAF3E8" }}>✓ Maintenance requests and status tracking</Typography>
          <Typography sx={{ color: "#EAF3E8" }}>✓ Local AI assistant for help and guidance</Typography>
        </Stack>
      </Box>

      {/* =================================================================
                Authentication Card
            ================================================================= */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 2, sm: 4 },
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", width: "100%", maxWidth: 440, mb: 3 }}>
          <BrandMark size={42} />
          <Box>
            <Typography sx={{ color: "primary.main", fontSize: 22, fontWeight: 800, letterSpacing: -0.6, lineHeight: 1.1 }}>Avasri</Typography>
            <Typography sx={{ color: "text.secondary", fontSize: 12.5, mt: 0.3 }}>From land to living.</Typography>
          </Box>
        </Stack>
        <Paper
          elevation={4}
          sx={{
            width: "100%",
            maxWidth: 440,
            p: 5,
            borderRadius: 3,
            border: "1px solid #DCE6DE",
            boxShadow: "0 16px 50px rgba(33, 75, 57, 0.10)",
          }}
        >
          <Stack spacing={3}>
            <Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                }}
              >
                {isLoginMode ? "Welcome Back" : "Create Account"}
              </Typography>

              <Typography sx={{ color: "text.secondary" }}>
                {isLoginMode
                  ? "Sign in to continue."
                  : "Create an account. An authorized property Owner must grant you access before you can use the workspace."}
              </Typography>
            </Box>
            {isLoginMode ? (
              <LoginForm />
            ) : (
              <RegisterForm
                onRegistrationSuccess={() => setIsLoginMode(true)}
              />
            )}
            <Typography variant="body2" align="center">
              {isLoginMode
                ? "Don't have an account? "
                : "Already have an account? "}

              <Link
                component="button"
                type="button"
                underline="hover"
                onClick={() => setIsLoginMode((previous) => !previous)}
              >
                {isLoginMode ? "Register" : "Login"}
              </Link>
            </Typography>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
};

export default AuthPage;
