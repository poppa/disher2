import { RECIPE_IMAGE_DIR } from '$app/env/private'
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import {
  imageVariants,
  recipeImageStorageExtension,
  type ImageVariant,
} from '#lib/recipes/images.ts'
import { isUuid } from '#lib/uuid.ts'

const storageDirectory = resolve(RECIPE_IMAGE_DIR ?? '.data/recipe-images')
const publicDirectories = ['static', 'public', 'build/client'].map(
  (directory) => resolve(directory),
)
const storageFile = (name: string) => `${name}${recipeImageStorageExtension}`

function assertPrivateDirectory(directory: string) {
  for (const publicDirectory of publicDirectories) {
    const subpath = relative(publicDirectory, directory)
    if (
      !isAbsolute(subpath) &&
      subpath !== '..' &&
      !subpath.startsWith(`..${sep}`)
    ) {
      throw new Error('RECIPE_IMAGE_DIR must be outside public assets.')
    }
  }
}

function recipeDirectory(recipeId: string) {
  if (!isUuid(recipeId)) throw new Error('Expected a recipe UUID.')
  assertPrivateDirectory(storageDirectory)
  return join(storageDirectory, recipeId)
}

function imageDirectory(recipeId: string, imageId: string) {
  if (!isUuid(imageId)) throw new Error('Expected a recipe image UUID.')
  return join(recipeDirectory(recipeId), imageId)
}

type RecipeImageFiles = Record<ImageVariant | 'original', Uint8Array>

export async function writeRecipeImageFiles(
  recipeId: string,
  imageId: string,
  files: RecipeImageFiles,
) {
  const directory = imageDirectory(recipeId, imageId)
  await mkdir(recipeDirectory(recipeId), { recursive: true })
  assertPrivateDirectory(await realpath(recipeDirectory(recipeId)))
  await mkdir(directory)
  try {
    await writeFile(join(directory, storageFile('original')), files.original)
    for (const variant of Object.values(imageVariants)) {
      await writeFile(join(directory, storageFile(variant)), files[variant])
    }
  } catch (error) {
    await removeRecipeImageFiles(recipeId, imageId)
    throw error
  }
}

export async function readRecipeImageFile(
  recipeId: string,
  imageId: string,
  variant: ImageVariant,
) {
  try {
    return await readFile(
      join(imageDirectory(recipeId, imageId), storageFile(variant)),
    )
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
    throw error
  }
}

export function removeRecipeImageFiles(recipeId: string, imageId?: string) {
  const directory = imageId
    ? imageDirectory(recipeId, imageId)
    : recipeDirectory(recipeId)
  return rm(directory, { recursive: true, force: true })
}
