import sharp from 'sharp'
import { expect, test } from 'vitest'
import { maxRecipeImageBytes } from '#lib/recipes/images.ts'
import { generateRecipeImageFiles } from './image-variants.ts'

test('recipe variants retain the private original and omit metadata from display files', async () => {
  const source = await sharp({
    create: { width: 520, height: 260, channels: 3, background: 'orange' },
  })
    .withExif({ IFD0: { Copyright: 'Disher test' } })
    .jpeg()
    .toBuffer()
  const file = new File([new Uint8Array(source)], 'pears.jpg')
  const variants = await generateRecipeImageFiles(file)
  expect(variants.original).toEqual(source)
  expect((await sharp(source).metadata()).exif).toBeDefined()
  const thumbnail = await sharp(variants.thumbnail).metadata()
  const display = await sharp(variants.display).metadata()
  expect(thumbnail.format).toBe('webp')
  expect(thumbnail.width).toBeLessThan(display.width)
  expect(thumbnail.exif).toBeUndefined()
  expect(display.exif).toBeUndefined()
})

test('recipe uploads reject oversized files and unsupported encoded formats', async () => {
  const oversized = new File(
    [new Uint8Array(maxRecipeImageBytes + 1)],
    'big.png',
  )
  await expect(generateRecipeImageFiles(oversized)).rejects.toThrow(
    'Choose an image up to 10 MiB.',
  )

  const gif = await sharp({
    create: { width: 2, height: 2, channels: 3, background: 'green' },
  })
    .gif()
    .toBuffer()
  await expect(
    generateRecipeImageFiles(
      new File([new Uint8Array(gif)], 'photo.png', { type: 'image/png' }),
    ),
  ).rejects.toThrow('Choose a JPEG, PNG, or WebP image.')
})
