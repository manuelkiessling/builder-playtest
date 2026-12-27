// Run on the game's own canvas, before Three caches any GL state. One small
// upload plus mip generation and a 1px readback fences each timed sample.
// This measures transfer work, never free RAM or the game's frame rate.
export function textureProbe(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!gl) throw new Error("WebGL 2 ist nicht verfügbar.");
  const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const texture = gl.createTexture(),
    frame = gl.createFramebuffer();
  const data = new Uint8Array(512 * 512 * 4),
    pixel = new Uint8Array(4);
  const times = [];
  try {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, 512, 512);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      9,
    );
    for (let i = 0; i < 4; i++) {
      data.fill(50 + i);
      const start = performance.now();
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        512,
        512,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const elapsed = performance.now() - start;
      if (gl.getError() !== gl.NO_ERROR || pixel[0] !== 50 + i)
        return { maxSize, uploadMs: null };
      if (i) times.push(elapsed);
    }
    return { maxSize, uploadMs: times.sort((a, b) => a - b)[1] };
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.deleteFramebuffer(frame);
    gl.deleteTexture(texture);
  }
}
