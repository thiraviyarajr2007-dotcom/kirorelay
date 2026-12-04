import { expect, test } from '@playwright/test';
import path from 'node:path';

const FIDELITY_DIR = path.resolve(process.cwd(), 'test-results', 'stitch-fidelity');

const SCREENS: Array<{ navLabel: string; slug: string }> = [
  { navLabel: 'Project Pulse', slug: 'project-pulse' },
  { navLabel: 'Incident Recovery', slug: 'incident-recovery' },
  { navLabel: 'GitHub Hub', slug: 'github-hub' },
  { navLabel: 'Deployments', slug: 'deployment-center' },
  { navLabel: 'Activity Timeline', slug: 'activity-timeline' },
  { navLabel: 'MCP Connections', slug: 'mcp-connections' },
  { navLabel: 'Settings', slug: 'settings' },
];

test.describe('Stitch Design Fidelity & Multi-Viewport Verification', () => {
  test('captures all 8 Light & 8 Dark screens, verifies local fonts/icons, and checks responsive widths', async ({
    page,
  }) => {
    const errors: string[] = [];
    const externalRequests: string[] = [];
    const failedAssets: string[] = [];

    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1:') && !url.startsWith('data:')) {
        externalRequests.push(url);
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedAssets.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // 1. First-run onboarding Light
    await expect(page.getByRole('dialog', { name: 'Welcome to KiroRelay' })).toBeVisible();
    await page.screenshot({
      path: path.join(FIDELITY_DIR, 'first-run-onboarding-implemented-light.png'),
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Explore Isolated Demo' }).click();
    await expect(page.getByRole('dialog', { name: 'Welcome to KiroRelay' })).toBeHidden();

    // 2. Capture all 7 main screens in Light theme
    for (const screen of SCREENS) {
      await page.getByRole('button', { name: screen.navLabel }).click();
      await page.waitForTimeout(180);
      await page.screenshot({
        path: path.join(FIDELITY_DIR, `${screen.slug}-implemented-light.png`),
        fullPage: true,
      });
    }

    // 3. Switch to Dark theme and capture onboarding + all 7 main screens
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    for (const screen of SCREENS) {
      await page.getByRole('button', { name: screen.navLabel }).click();
      await page.waitForTimeout(180);
      await page.screenshot({
        path: path.join(FIDELITY_DIR, `${screen.slug}-implemented-dark.png`),
        fullPage: true,
      });
    }

    await page.getByRole('button', { name: 'Open onboarding guide' }).click();
    await expect(page.getByRole('dialog', { name: 'Welcome to KiroRelay' })).toBeVisible();
    await page.screenshot({
      path: path.join(FIDELITY_DIR, 'first-run-onboarding-implemented-dark.png'),
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Dismiss' }).click();

    // 4. Switch back to Light and check responsive widths (260, 360, 780, 1440)
    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await page.getByRole('button', { name: 'Project Pulse' }).click();

    for (const width of [260, 360, 780, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
      await page.screenshot({
        path: path.join(FIDELITY_DIR, `responsive-${width}.png`),
        fullPage: true,
      });
    }

    expect(externalRequests, 'Should have zero external CDN requests').toEqual([]);
    expect(failedAssets, 'Should have zero 4xx/5xx asset responses').toEqual([]);
    expect(errors, 'Should have zero console or page errors').toEqual([]);
  });
});
