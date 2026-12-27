// Diagnostics only. A histogram does not measure realism.
export function measure({ data, width, height }) {
  const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const luma = Math.round(
      0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2],
    );
    histogram[luma]++;
  }
  const n = width * height;
  function at(p) {
    let count = 0;
    for (let i = 0; i < 256; i++) {
      count += histogram[i];
      if (count >= p * n) return i;
    }
  }
  return {
    median: at(0.5),
    range: at(0.95) - at(0.05),
    blackPercent: +((100 * histogram[0]) / n).toFixed(3),
    whitePercent: +((100 * histogram[255]) / n).toFixed(3),
  };
}
