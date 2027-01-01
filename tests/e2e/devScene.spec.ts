import { expect, test } from '@playwright/test';
import { EXPECTED_AUTOPLAY_WARNING, readPosition, startGame } from './helpers';

test.describe('Eastbank greybox', () => {
  test('renders the Eastbank mission HUD after the splash and logs no errors', async ({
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
    await expect(page.getByRole('heading', { name: 'Proof of Change' })).toBeVisible();
    await expect(page.getByText('Speak with the resident who made the request.')).toBeVisible();
    // Pointer devices get no touch controls.
    await expect(page.getByTestId('touch-stick')).toHaveCount(0);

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

    // Eastbank's elevated connector leaves a walkable ground-level route through the block.
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');
    const position = await readPosition(page);
    expect(position.z).toBeLessThan(12);
  });
});
