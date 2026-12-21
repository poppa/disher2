export const maxRecipeImages = 12;
export const maxRecipeImageBytes = 10 * 1024 * 1024;
const multipartOverheadBytes = 128 * 1024;
export const recipeImageRequestBytes = maxRecipeImageBytes + multipartOverheadBytes;
export const recipeImageTypes = ['jpeg', 'png', 'webp'] as const;
export const recipeImageAccept = recipeImageTypes.map((format) => `image/${format}`).join(',');
export const recipeImageStorageExtension = '.recipe-image';
export const recipeImageMediaType = 'image/webp';
export const imageVariants = { thumbnail: 'thumbnail', display: 'display' } as const;
export const galleryActions = {
  upload: 'upload', describe: 'describe', cover: 'cover', moveUp: 'move-up', moveDown: 'move-down', remove: 'remove'
} as const;
export type ImageVariant = (typeof imageVariants)[keyof typeof imageVariants];

export function isImageVariant(value: string): value is ImageVariant {
  return value === imageVariants.thumbnail || value === imageVariants.display;
}

export function recipeGalleryHref(recipeId: string) {
  return `/recipes/${recipeId}/images`;
}

export function recipeImageHref(recipeId: string, imageId: string, variant: ImageVariant) {
  return `${recipeGalleryHref(recipeId)}/${imageId}/${variant}`;
}

export function selectCoverImage<T extends { isCover: boolean }>(images: readonly T[]) {
  return images.find(({ isCover }) => isCover) ?? images[0];
}
