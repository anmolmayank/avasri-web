import { Box } from "@mui/material";

interface BrandMarkProps {
  readonly size?: number;
}

/** Reusable Avasri brand mark. The product name is rendered as accessible text beside it. */
export default function BrandMark({ size = 40 }: BrandMarkProps) {
  return (
    <Box
      component="img"
      src="/favicon.svg"
      alt=""
      aria-hidden="true"
      sx={{ width: size, height: size, flexShrink: 0, display: "block" }}
    />
  );
}
