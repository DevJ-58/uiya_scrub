export async function loadSequence(manifest, name, onBitmap) {
  const meta = manifest[name];
  const sequence = { n: meta.frames, frames: [] };
  for (let i = 0; i < meta.frames; i += 10) {
    await Promise.all(Array.from({ length: Math.min(10, meta.frames - i) }, async (_, j) => {
      const index = i + j;
      const response = await fetch(`${meta.dir}${String(index + 1).padStart(4, '0')}.webp`);
      const bitmap = await createImageBitmap(await response.blob(), { imageOrientation: 'flipY' });
      sequence.frames[index] = bitmap;
      onBitmap?.(sequence, index);
    }));
  }
  return sequence;
}
