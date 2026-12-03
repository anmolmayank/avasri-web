import { Box } from "@mui/material";

interface BrandMarkProps {
  readonly size?: number;
}

/** Official Avasri house-and-leaf brand mark. The wordmark is rendered as accessible text beside it. */
export default function BrandMark({ size = 40 }: BrandMarkProps) {
  return (
    <Box
      component="img"
      src="/avasri-mark.svg"
      alt="Avasri"
      sx={{ width: size, height: size, flexShrink: 0, display: "block" }}
    />
  );
}
