import { test, expect } from '@playwright/test';

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/*firestore.googleapis.com/**', (route) => route.abort());
  });

  test('should render the headline and subtitle', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toContainText('El mejor');
    await expect(page.locator('h1')).toContainText('tipo de cambio');
    await expect(
      page.getByText('para cambiar dólares y soles online en Perú')
    ).toBeVisible();
  });

  test('should show an error instead of the converter when the rates document is unavailable', async ({ page }) => {
    await page.goto('/');

    await expect(
      page.getByText('No se encontró el documento de tasas de cambio')
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Iniciar operación/ })).toHaveCount(0);
  });
});
