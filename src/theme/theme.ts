/**
 * Global Material UI theme for Avasri.
 * Palette aligned with the official Avasri Brand Identity Board.
 */
import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#0E3B2E",
      light: "#1F7A4C",
      dark: "#082B21",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#1F7A4C",
      light: "#A8D5A1",
      dark: "#145A38",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#F3F8F4",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#17352B",
      secondary: "#59665F",
    },
    divider: "#DCE7DF",
    success: {
      main: "#1F7A4C",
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
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 10 },
        containedPrimary: {
          boxShadow: "none",
          "&:hover": { boxShadow: "none", backgroundColor: "#1F7A4C" },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: { borderColor: "#DCE7DF" },
      },
    },
  },
});

export default theme;
