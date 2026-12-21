const hexToRgb = (hex: string): [number, number, number] => {
  const value = hex.replace('#', '');
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
};

const rgbToHex = (rgb: [number, number, number]): string =>
  `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;

export const OUTPUT_PALETTE = ['#5b8aa8', '#2f9cbe', '#1fae9c', '#3fbb6d', '#8cc63f'];
export const CLOUD_PALETTE = ['#a7bdd1', '#89a4bf', '#6b89a8', '#4f7194', '#35597f'];

const sample = (palette: string[], ratio: number): string => {
  const clamped = Math.min(1, Math.max(0, ratio));
  const position = clamped * (palette.length - 1);
  const lower = Math.floor(position);
  const upper = Math.min(palette.length - 1, lower + 1);
  const mix = position - lower;
  const from = hexToRgb(palette[lower]);
  const to = hexToRgb(palette[upper]);
  return rgbToHex([
    from[0] + (to[0] - from[0]) * mix,
    from[1] + (to[1] - from[1]) * mix,
    from[2] + (to[2] - from[2]) * mix,
  ]);
};

export const outputColor = (ratio: number): string => sample(OUTPUT_PALETTE, ratio);

export const cloudColor = (ratio: number): string => sample(CLOUD_PALETTE, ratio);
