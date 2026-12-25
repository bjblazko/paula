// Halbiert ein Pixelbild: gemittelte Farbe, dunkle Konturpixel zählen stärker und bleiben so stehen.
export function halve({ data, w, h }, out = new Uint8ClampedArray((w >> 1) * (h >> 1) * 4)) {
  const ow = w >> 1, oh = h >> 1;
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
    let r = 0, g = 0, b = 0, sum = 0, count = 0;
    for (let k = 0; k < 4; k++) {
      const i = ((y * 2 + (k >> 1)) * w + x * 2 + (k & 1)) * 4;
      if (!data[i + 3]) continue;
      const weight = data[i] + data[i + 1] + data[i + 2] < 210 ? 3 : 1;
      r += data[i] * weight; g += data[i + 1] * weight; b += data[i + 2] * weight;
      sum += weight;
      count++;
    }
    const o = (y * ow + x) * 4, solid = count > 1;
    out[o] = solid ? r / sum : 0; out[o + 1] = solid ? g / sum : 0; out[o + 2] = solid ? b / sum : 0; out[o + 3] = solid ? 255 : 0;
  }
  return { data: out, w: ow, h: oh };
}
