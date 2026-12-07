/** Danh sách kiểu dither, dùng được ở cả server và client. */
export const DITHER_VARIANTS = [
  "bayer",
  "halftone",
  "hatch",
  "stipple",
] as const;
export type DitherVariant = (typeof DITHER_VARIANTS)[number];
export const DITHER_LABEL: Record<DitherVariant, string> = {
  bayer: "Bayer",
  halftone: "Chấm tròn",
  hatch: "Kẻ chéo",
  stipple: "Hạt",
};
