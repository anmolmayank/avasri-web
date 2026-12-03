# Avasri Brand System

The React application now uses the approved Avasri brand identity.

## Official palette

| Token | Value | Usage |
|---|---|---|
| Primary | `#0E3B2E` | Brand mark, primary actions, navigation |
| Secondary | `#1F7A4C` | Secondary actions and interactive states |
| Accent | `#A8D5A1` | Highlights and selected states |
| Background | `#F3F8F4` | Application background |
| Surface | `#FFFFFF` | Cards, dialogs and content surfaces |
| Typography | Inter | Application typography |

## Brand assets and implementation

- `public/avasri-mark.svg` — official house-and-leaf mark used inside the application.
- `public/favicon.svg` — browser favicon using the same mark.
- `src/shared/components/BrandMark.tsx` — reusable React component for the mark.
- `src/styles/avasri-brand.css` — global CSS variables and base styles.
- `src/theme/theme.ts` — Material UI palette, typography and component defaults.
- `src/main.tsx` — loads the global brand stylesheet.

## Usage

Use the MUI theme palette (`primary`, `secondary`, `background`, `text`) for Material UI components. For non-MUI styles, use the `--avasri-*` CSS custom properties defined in `src/styles/avasri-brand.css`.

Brand tagline: **From land to living.**
