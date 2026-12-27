// The canvas fills the CSS viewport, but WebGL and the effect composer share
// one shared drawing buffer. Use the short side so rotation preserves the budget.
// Round the long dimension to an even pixel count for half-resolution passes.
export function renderSize(width, height, dpr, target = 960) {
  const short = Math.max(1, Math.min(width, height));
  const pixels = Math.max(1, Math.min(target, Math.floor(short * dpr)));
  const long = Math.max(
    2,
    2 * Math.round((Math.max(width, height) * pixels) / short / 2),
  );
  return width >= height ? [long, pixels] : [pixels, long];
}
