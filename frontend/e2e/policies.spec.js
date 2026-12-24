import { test, expect } from '@playwright/test';

const policiesPayload = {
  sections: [
    {
      key: 'terms',
      tab_label: 'قوانین خرید',
      title: 'قوانین ثبت سفارش',
      clauses: [{ id: 1, heading: 'ثبت سفارش', body: 'متن قوانین خرید' }],
    },
    {
      key: 'privacy',
      tab_label: 'حریم خصوصی',
      title: 'سیاست حریم خصوصی',
      clauses: [{ id: 2, heading: 'اطلاعات', body: 'متن حریم خصوصی' }],
    },
    {
      key: 'returns',
      tab_label: 'شرایط مرجوعی',
      title: 'شرایط بازگشت کالا',
      clauses: [{ id: 3, heading: 'مهلت', body: 'متن شرایط مرجوعی' }],
    },
  ],
  faqs: [
    { id: 1, question: 'چطور سفارش را پیگیری کنم؟', answer: 'از پنل کاربری قابل پیگیری است.' },
  ],
};

async function mockPoliciesApi(page, payload = policiesPayload) {
  await page.route('**/api/core/policies/', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(payload),
    });
  });
}

test.describe('Policies page browser coverage', () => {
  test('loads API content and supports mouse and keyboard tab navigation', async ({ page }) => {
    await mockPoliciesApi(page);
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/policies');
    await expect(page.getByRole('heading', { name: 'قوانین و مقررات' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'قوانین ثبت سفارش' })).toBeVisible();

    const termsTab = page.getByRole('tab', { name: 'قوانین خرید' });
    const privacyTab = page.getByRole('tab', { name: 'حریم خصوصی' });
    await termsTab.focus();
    await page.keyboard.press('ArrowRight');

    await expect(privacyTab).toBeFocused();
    await expect(privacyTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'سیاست حریم خصوصی' })).toBeVisible();

    await page.getByRole('tab', { name: 'شرایط مرجوعی' }).click();
    await expect(page.getByRole('heading', { name: 'شرایط بازگشت کالا' })).toBeVisible();

    await page.getByRole('tab', { name: 'سوالات متداول' }).click();
    const question = page.getByText('چطور سفارش را پیگیری کنم؟');
    await expect(question).toBeVisible();
    const answer = page.getByText('از پنل کاربری قابل پیگیری است.');
    await expect(answer).toBeHidden();
    await question.click();
    await expect(answer).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('has no horizontal overflow on common mobile, tablet and desktop widths', async ({ page }) => {
    await mockPoliciesApi(page);

    for (const width of [360, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/policies');
      await expect(page.getByRole('heading', { name: 'قوانین و مقررات' })).toBeVisible();

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));

      expect(
        dimensions.document,
        `Horizontal overflow at viewport width ${width}px`,
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  });

  test('renders HTML-like API content as inert text', async ({ page }) => {
    let dialogCount = 0;
    page.on('dialog', async (dialog) => {
      dialogCount += 1;
      await dialog.dismiss();
    });

    await mockPoliciesApi(page, {
      sections: [{
        key: 'terms',
        tab_label: 'قوانین خرید',
        title: 'عنوان تست امنیت',
        clauses: [{
          id: 9,
          heading: '<img src=x onerror=alert(1)>',
          body: '<script>alert(1)</script>',
        }],
      }],
      faqs: [],
    });

    await page.goto('/policies');
    await expect(page.getByText('<script>alert(1)</script>')).toBeVisible();
    await expect(page.getByText('<img src=x onerror=alert(1)>')).toBeVisible();
    const policyPanel = page.locator('#policies-panel');
    await expect(policyPanel.locator('script')).toHaveCount(0);
    await expect(policyPanel.locator('img[src="x"]')).toHaveCount(0);
    expect(dialogCount).toBe(0);
  });

  test('keeps bundled policy content visible when the public API is unavailable', async ({ page }) => {
    await page.route('**/api/core/policies/', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Service unavailable' }),
      });
    });

    await page.goto('/policies');
    await expect(page.getByRole('heading', { name: 'قوانین ثبت سفارش و خرید' })).toBeVisible();
    await expect(page.getByText(/تمامی فرآیندهای خرید در گالری طلا/)).toBeVisible();
  });

});
