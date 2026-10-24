/**
 * Global Material UI theme for Avasri.
 * Keep the core palette centralized so shared controls and pages feel consistent.
 */
import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#285C49",
      light: "#4F7D66",
      dark: "#1E4636",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#45664C",
      light: "#DCE9D8",
      dark: "#2E4735",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#F4F7F2",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#20342B",
      secondary: "#65746A",
    },
    divider: "#DCE6DE",
    success: {
      main: "#28734D",
    },
  },
  typography: {
    fontFamily: ["Inter", "Roboto", "Helvetica", "Arial", "sans-serif"].join(","),
    h4: { fontWeight: 700, letterSpacing: "-0.025em" },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 9 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: { borderColor: "#DCE6DE" },
      },
    },
  },
});

export default theme;
