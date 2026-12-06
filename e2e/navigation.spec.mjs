import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  // Keep synthetic browser visits out of the site's Google tag.
  await context.route('https://www.googletagmanager.com/**', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }));
});

test('opens the Field Guide from the homepage', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore the guide' }).click();

  await expect(page).toHaveURL('/guides/');
  await expect(page.getByRole('heading', { name: 'Follow your curiosity' })).toBeVisible();
});

test('opens a featured article from the homepage', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Airsoft BBs, Gel Rounds & Foam Darts/ }).click();

  await expect(page).toHaveURL('/guides/en/airsoft-gel-blaster-nerf');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Airsoft BBs, Gel Rounds & Foam Darts');
});

test('uses one language picker to open the Chinese guide', async ({ page, isMobile }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const picker = nav.getByText('Language', { exact: true });

  await expect(picker).toHaveCount(1);
  await expect(page.locator('a[hreflang]')).toHaveCount(6);
  if (isMobile) {
    await picker.tap();
  } else {
    await picker.press('Space');
  }
  const chinese = nav.getByRole('link', { name: '简体中文' });
  await expect(chinese).toBeVisible();
  await chinese.click();

  await expect(page).toHaveURL('/guides/index.zh');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute('href', 'https://gelblasterparts.com/guides/index.zh');
  await expect(page.locator('head link[hreflang]')).toHaveCount(7);
  await expect(page.locator('head link[hreflang="en"]')).toHaveAttribute('href', 'https://gelblasterparts.com/guides/');
});
