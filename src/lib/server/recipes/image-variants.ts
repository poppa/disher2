import sharp from 'sharp';
import { maxRecipeImageBytes, recipeImageTypes } from '#lib/recipes/images.ts';

const thumbnailSize = 480;
const displaySize = 1920;
const maxSourcePixels = 64_000_000;

export class InvalidRecipeImage extends Error {}

export async function generateRecipeImageFiles(file: File) {
  if (!file.size) throw new InvalidRecipeImage('Choose an image to upload.');
  if (file.size > maxRecipeImageBytes) throw new InvalidRecipeImage('Choose an image up to 10 MiB.');

  const original = Buffer.from(await file.arrayBuffer());
  try {
    const input = sharp(original, { limitInputPixels: maxSourcePixels });
    const metadata = await input.metadata();
    if (!recipeImageTypes.some((format) => format === metadata.format)) {
      throw new InvalidRecipeImage('Choose a JPEG, PNG, or WebP image.');
    }

    const resize = (size: number) => input.clone().autoOrient()
      .resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp().toBuffer();
    const [thumbnail, display] = await Promise.all([resize(thumbnailSize), resize(displaySize)]);
    return { original, thumbnail, display };
  } catch (error) {
    if (error instanceof InvalidRecipeImage) throw error;
    throw new InvalidRecipeImage('Choose a readable JPEG, PNG, or WebP image.');
  }
}
