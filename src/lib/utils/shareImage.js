import { drawGradient } from "./gradient.js";

// Not used yet: sharing is text only for now (see shareText.js). Kept for a
// picture version later. Resolves to a PNG of a puzzle's solved gradient.
export function gradientImage(puzzle, name = "chromatic.png") {
  const canvas = document.createElement("canvas");
  drawGradient(canvas, puzzle, 1080);
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob && new File([blob], name, { type: "image/png" })), "image/png"),
  );
}
