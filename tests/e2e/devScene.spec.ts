import { expect, test, type Page } from '@playwright/test';

/** Parses "x, y, z" from the HUD position row. */
async function readPosition(page: Page): Promise<{ x: number; y: number; z: number }> {
  const text = await page.getByTestId('hud-position').innerText();
  const [x, y, z] = text.split(',').map((part) => Number.parseFloat(part));
  if (x === undefined || y === undefined || z === undefined || [x, y, z].some(Number.isNaN)) {
    throw new Error(`Could not parse player position: "${text}"`);
  }
  return { x, y, z };
}

/**
 * The shared splash runs first and any key skips it. Input is only enabled once the splash is gone,
 * so tests wait for the HUD, which appears at that point.
 */
async function startGame(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForSelector('canvas.stage__canvas');
  // Before the splash ends, the HUD (and so the game's UI) must not be shown.
  await expect(page.getByTestId('dev-hud')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud-fps')).not.toHaveText(/^0 fps$/);
}

/**
 * Chrome blocks audio until a user gesture. The splash plays its jingle only after one, so this
 * warning is expected on load and is not a fault. Every other error or warning still fails the test.
 */
const EXPECTED_AUTOPLAY_WARNING = /AudioContext was not allowed to start/;

test.describe('dev test scene', () => {
  test('renders after the splash, shows the HUD and footer, and logs no errors', async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error' && message.type() !== 'warning') return;
      if (EXPECTED_AUTOPLAY_WARNING.test(message.text())) return;
      problems.push(`${message.type()}: ${message.text()}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

    await startGame(page);

    await expect(page.getByText('Built by TheBooleanJulian')).toBeVisible();
    const canvas = page.locator('canvas.stage__canvas');
    const box = await canvas.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(200);
    await expect(page.getByTestId('hud-grounded')).toHaveText('yes');

    await page.screenshot({ path: 'docs/screenshots/dev-scene.png' });
    expect(problems).toEqual([]);
  });

  test('moves the player forward with W and stays grounded', async ({ page }) => {
    await startGame(page);
    const before = await readPosition(page);

    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');

    const after = await readPosition(page);
    // The camera starts behind the player looking toward -Z, so forward is -Z.
    expect(before.z - after.z).toBeGreaterThan(1);
    expect(Math.abs(after.x - before.x)).toBeLessThan(0.2);
    await expect(page.getByTestId('hud-grounded')).toHaveText('yes');
  });

  test('dragging rotates the camera and changes its yaw', async ({ page }) => {
    await startGame(page);
    const before = await page.getByTestId('hud-camera').innerText();

    await page.mouse.move(640, 360);
    await page.mouse.down();
    await page.mouse.move(760, 360, { steps: 12 });
    await page.mouse.up();

    await expect(page.getByTestId('hud-camera')).not.toHaveText(before);
  });

  test('the wall stops the player instead of letting them pass through', async ({ page }) => {
    await startGame(page);

    // The wall's near face is at z = -6.75. Walking for six seconds would cover about 13 m.
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(6000);
    await page.keyboard.up('KeyW');

    const position = await readPosition(page);
    expect(position.z).toBeGreaterThan(-6.9);
    expect(position.z).toBeLessThan(-5);
  });
});
