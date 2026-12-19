// Paints a puzzle's solved gradient: one pixel per tile, then the browser's
// smoothing blends them as it scales up. Used by the win screen and for sharing.
export function drawGradient(canvas, { cols, rows, palette }, width) {
  const tiny = document.createElement("canvas");
  tiny.width = cols;
  tiny.height = rows;
  const tctx = tiny.getContext("2d");
  palette.forEach((color, i) => {
    tctx.fillStyle = color;
    tctx.fillRect(i % cols, Math.floor(i / cols), 1, 1);
  });

  canvas.width = width;
  canvas.height = Math.round((width * rows) / cols);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Sample from pixel centers so the corner colors reach the image edges.
  ctx.drawImage(tiny, 0.5, 0.5, cols - 1, rows - 1, 0, 0, canvas.width, canvas.height);
}
