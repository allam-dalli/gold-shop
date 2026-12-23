import { test, expect } from '@playwright/test';

test.describe('About page browser checks', () => {

  test('shows and clears field validation errors while the user types', async ({ page }) => {
    await page.goto('/about');

    const name = page.getByLabel('نام و نام خانوادگی');
    await name.fill('Ali123');
    await expect(name).toHaveValue('');
    await expect(page.getByText('نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.')).toBeVisible();

    await name.fill('Ali Smith');
    await expect(page.getByText('نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.')).toHaveCount(0);

    const phone = page.getByLabel('شماره موبایل');
    await phone.fill('0912');
    await expect(phone).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#contact-phone-error')).toContainText('شماره موبایل باید ۱۱ رقم و با 09 شروع شود.');
    await phone.fill('09123456789');
    await expect(phone).toHaveAttribute('aria-invalid', 'false');
    await expect(page.locator('#contact-phone-error')).toHaveCount(0);

    const message = page.getByLabel('متن پیام');
    await message.fill('   ');
    await expect(page.getByText('متن پیام نمی‌تواند فقط شامل فاصله باشد.')).toBeVisible();
    await message.fill('متن معتبر برای تست');
    await expect(page.getByText('متن پیام نمی‌تواند فقط شامل فاصله باشد.')).toHaveCount(0);
  });

  test('loads the page without uncaught browser errors', async ({ page }) => {
    const pageErrors = [];
    const consoleErrors = [];

    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await page.goto('/about');
    await expect(page.getByRole('heading', { name: /ارتباط با ما/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /ارسال پیام/ })).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('keeps the About page within common viewport widths', async ({ page }) => {
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/about');
      await expect(page.getByRole('heading', { name: /داستان ما/ })).toBeVisible();

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));

      expect(
        dimensions.document,
        `Horizontal overflow at viewport width ${width}px`
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  });

  test('shows client-side validation and does not send an empty form', async ({ page }) => {
    let contactRequests = 0;
    await page.route('**/api/core/contact/', async (route) => {
      contactRequests += 1;
      await route.fulfill({ status: 201, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/about');
    await page.getByRole('button', { name: /ارسال پیام/ }).click();

    await expect(page.getByRole('alert')).toContainText('لطفاً نام، شماره موبایل و متن پیام را پر کنید');
    expect(contactRequests).toBe(0);
  });

  test('submits a valid contact form and displays success feedback', async ({ page }) => {
    let submittedPayload;
    await page.route('**/api/core/contact/', async (route) => {
      submittedPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'created' }),
      });
    });

    await page.goto('/about');
    await page.getByLabel('نام و نام خانوادگی').fill('علی رضایی');
    await page.getByLabel('شماره موبایل').fill('09123456789');
    await page.getByLabel('متن پیام').fill('پیام آزمایشی مرورگر');

    await page.getByRole('button', { name: /ارسال پیام/ }).click();

    await expect(page.getByRole('status')).toContainText('پیام شما با موفقیت ارسال شد');
    expect(submittedPayload).toMatchObject({
      name: 'علی رضایی',
      phone: '09123456789',
      message: 'پیام آزمایشی مرورگر',
    });
    await expect(page.getByLabel('نام و نام خانوادگی')).toHaveValue('');
    await expect(page.getByLabel('شماره موبایل')).toHaveValue('');
    await expect(page.getByLabel('متن پیام')).toHaveValue('');
  });

  test('treats HTML-like message content as plain form data', async ({ page }) => {
    const payload = "<img src=x onerror=alert('XSS')>";
    let submittedPayload;
    let dialogCount = 0;

    page.on('dialog', async (dialog) => {
      dialogCount += 1;
      await dialog.dismiss();
    });

    await page.route('**/api/core/contact/', async (route) => {
      submittedPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'created' }),
      });
    });

    await page.goto('/about');
    await page.getByLabel('نام و نام خانوادگی').fill('علی رضایی');
    await page.getByLabel('شماره موبایل').fill('09123456789');
    await page.getByLabel('متن پیام').fill(payload);

    await expect(page.getByLabel('متن پیام')).toHaveValue(payload);
    expect(dialogCount).toBe(0);

    await page.getByRole('button', { name: /ارسال پیام/ }).click();
    await expect(page.getByRole('status')).toContainText('پیام شما با موفقیت ارسال شد');

    expect(submittedPayload.message).toBe(payload);
    expect(dialogCount).toBe(0);
  });

  test('preserves form values when the contact API fails', async ({ page }) => {
    await page.route('**/api/core/contact/', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Service unavailable' }),
      });
    });

    await page.goto('/about');
    await page.getByLabel('نام و نام خانوادگی').fill('علی رضایی');
    await page.getByLabel('شماره موبایل').fill('09123456789');
    await page.getByLabel('متن پیام').fill('پیام برای بررسی خطا');

    await page.getByRole('button', { name: /ارسال پیام/ }).click();

    await expect(page.getByRole('alert')).toContainText('ارسال پیام ناموفق بود');
    await expect(page.getByLabel('نام و نام خانوادگی')).toHaveValue('علی رضایی');
    await expect(page.getByLabel('شماره موبایل')).toHaveValue('09123456789');
    await expect(page.getByLabel('متن پیام')).toHaveValue('پیام برای بررسی خطا');
  });

});
