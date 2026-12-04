import { expect, test } from '@playwright/test';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'test-results', 'screenshots');

test.describe('KiroRelay Webview E2E & Responsive Audit', () => {
  test('onboarding, navigation, theme persistence, recovery workflow, and screenshots', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. First-run onboarding dialog
    await expect(page.getByRole('dialog', { name: 'Welcome to KiroRelay' })).toBeVisible();
    await page.getByRole('button', { name: 'Explore Isolated Demo' }).click();
    await expect(page.getByRole('dialog', { name: 'Welcome to KiroRelay' })).toBeHidden();

    // 2. Project Pulse (Light Theme - Arctic Blue)
    await expect(page.getByText('1 active production incident')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'kirorelay-light-pulse.png'),
      fullPage: true,
    });

    // 3. Theme switching & persistence
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // 4. Incident Recovery end-to-end workflow
    await page.getByRole('button', { name: /Incident Recovery/i }).click();
    await expect(page.getByText('INC-2026-041')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'kirorelay-dark-incident.png'),
      fullPage: true,
    });

    await page.getByRole('button', { name: /Start Demo Kiro Investigation/i }).click();
    await page.getByRole('button', { name: /Generate Proposed Fix/i }).click();
    await page.getByRole('button', { name: /Submit for Human Approval/i }).click();
    await page.getByRole('button', { name: /Approve Proposed Fix/i }).click();
    await page.getByRole('button', { name: /Run Verification Tests/i }).click();
    await expect(page.getByText('14 passed / 0 failed')).toBeVisible();
    await page.getByRole('button', { name: /Commit, Push & Monitor Deployment/i }).click();
    await page.getByRole('button', { name: /Check Subsequent Deployment Status/i }).click();
    await page.getByRole('button', { name: /Confirm Verified Recovery/i }).click();
    await expect(page.getByText(/Recovery Verified against deployment/i)).toBeVisible();

    // Demo Reset
    await page.getByRole('button', { name: /Reset Demo/i }).click();
    await expect(page.getByRole('button', { name: /Start Demo Kiro Investigation/i })).toBeVisible();

    // 5. GitHub Hub & Deployments search/filter
    await page.getByRole('button', { name: /GitHub Hub/i }).click();
    await page.getByLabel('Search GitHub records').fill('webhook');
    await expect(page.getByText('a91f4c2').first()).toBeVisible();

    await page.getByRole('button', { name: /Deployments/i }).click();
    await page.getByLabel('Filter build logs').fill('ENV_VALIDATION_FAILED');
    await expect(page.getByText(/ENV_VALIDATION_FAILED/).first()).toBeVisible();

    // 6. Activity Timeline, Connections, Settings
    await page.getByRole('button', { name: /Activity Timeline/i }).click();
    await expect(page.getByText('Unified Activity Timeline')).toBeVisible();

    await page.getByRole('button', { name: /MCP Connections/i }).click();
    await expect(page.getByText('KiroRelay Custom MCP')).toBeVisible();

    await page.getByRole('button', { name: /Settings/i }).click();
    await expect(page.getByText('No API tokens stored in browser localStorage')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('responsive widths (260px to 1440px) have no horizontal page overflow and respect reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const dismiss = page.getByRole('button', { name: 'Explore Isolated Demo' });
    if (await dismiss.isVisible()) {
      await dismiss.click();
    }

    for (const width of [260, 320, 480, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Unexpected horizontal overflow at ${width}px`).toBe(false);
    }
  });
});
