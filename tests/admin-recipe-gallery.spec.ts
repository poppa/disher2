import { expect, test } from '@playwright/test';
import { addCategory } from './support/categories.ts';
import { openRecipeGallery, saveRecipeDraft, uploadRecipeImage } from './support/recipes.ts';
import { bounds, coverRatio, expectPageFits, expectTapTarget, phoneWidth, resize } from './support/layout.ts';

test('a saved recipe gallery supplies its cover and follows publication visibility', async ({ page, browser }) => {
  const category = 'Gallery recipes';
  await addCategory(page, category);
  await saveRecipeDraft(page, 'Gallery pears', category);
  const description = page.getByRole('textbox', { name: 'Description', exact: true });
  await description.fill('A recipe description still being edited.');
  const galleryPage = await openRecipeGallery(page);

  await uploadRecipeImage(galleryPage, 'Red pears', 'red');
  const portrait = { width: 500, height: 1500 };
  await uploadRecipeImage(galleryPage, 'Green pears', 'green', portrait);
  for (const stage of ['Peeled', 'Sliced', 'Poached']) {
    await uploadRecipeImage(galleryPage, `${stage} pears`, 'gold');
  }
  const second = galleryPage.getByRole('region', { name: 'Image 2' });
  await second.getByRole('button', { name: 'Set as cover' }).click();
  await expect(second.getByText('Cover image', { exact: true })).toBeVisible();
  const thumbnail = await second.getByRole('img', { name: 'Green pears' }).getAttribute('src');
  if (!thumbnail) throw new Error('Missing gallery thumbnail.');

  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const publicPage = await visitor.newPage();
    expect((await publicPage.request.get(thumbnail)).status()).toBe(404);
    await expect(description).toHaveValue('A recipe description still being edited.');
    await page.getByRole('button', { name: 'Publish recipe' }).click();
    await expect(page).toHaveURL(/\/recipes\/gallery-pears$/);
    const publicUrl = page.url();

    await publicPage.goto('/recipes');
    const card = publicPage.getByRole('listitem').filter({ has: publicPage.getByRole('link', { name: 'Gallery pears' }) });
    const crop = card.getByRole('img', { name: 'Green pears' });
    await expect(crop).toHaveAttribute('src', thumbnail);
    await expect(crop).toHaveCSS('object-fit', 'cover');
    const preview = await bounds(crop);
    expect(preview.width / preview.height).toBeCloseTo(coverRatio);
    await card.getByRole('link', { name: 'Gallery pears' }).click();
    const hero = await bounds(publicPage.getByRole('article').getByRole('img', { name: 'Green pears' }));
    expect(hero.height).toBeLessThan(publicPage.viewportSize()!.height);
    expect(hero.width / hero.height).toBeCloseTo(portrait.width / portrait.height);
    await resize(publicPage, phoneWidth);
    await expectPageFits(publicPage);
    const gallery = publicPage.getByRole('region', { name: 'Recipe gallery' });
    const photos = gallery.getByRole('link');
    await expectTapTarget(photos.first());
    expect((await bounds(photos.last())).y).toBeGreaterThan((await bounds(photos.first())).y);
    const largerImage = await gallery.getByRole('link', { name: 'View Green pears' }).getAttribute('href');
    if (!largerImage) throw new Error('Missing larger gallery image.');
    const response = await publicPage.request.get(largerImage);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/webp');

    await galleryPage.reload();
    await second.getByRole('button', { name: 'Move image up' }).click();
    const first = galleryPage.getByRole('region', { name: 'Image 1' });
    await expect(first.getByRole('img', { name: 'Green pears' })).toBeVisible();
    await first.getByRole('button', { name: 'Remove image' }).click();
    await expect(first.getByRole('img', { name: 'Red pears' })).toBeVisible();
    await publicPage.reload();
    const remaining = await publicPage.getByRole('img', { name: 'Red pears' }).getAttribute('src');
    if (!remaining) throw new Error('Missing fallback cover.');
    expect((await publicPage.request.get(largerImage)).status()).toBe(404);

    await page.goto(publicUrl);
    await page.getByRole('link', { name: 'Edit recipe' }).click();
    await page.getByRole('button', { name: 'Unpublish recipe' }).click();
    await expect(page.getByRole('status')).toHaveText('Recipe unpublished.');
    expect((await publicPage.request.get(remaining)).status()).toBe(404);
  } finally {
    await visitor.close();
    await galleryPage.close();
  }
});
