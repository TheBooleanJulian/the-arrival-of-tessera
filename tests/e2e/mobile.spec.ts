import { expect, test, type Page } from '@playwright/test';
import {
  EXPECTED_AUTOPLAY_WARNING,
  readPosition,
  startGameOnTouch,
  touchEnd,
  touchMove,
  touchStart,
  type TouchSession,
} from './helpers';

/** Reads the distance in metres from the HUD camera row, e.g. "yaw 0° · pitch 20° · 4.5 m". */
function cameraDistance(text: string): number {
  const match = /([\d.]+) m$/.exec(text);
  if (!match?.[1]) throw new Error(`Could not parse camera distance: "${text}"`);
  return Number.parseFloat(match[1]);
}

/** Centre of an element, in page coordinates. */
async function centreOf(locator: ReturnType<Page['getByTestId']>) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Element has no layout box');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A point on the view that is clear of the HUD, the stick and the Run button. */
async function openViewPoint(page: Page) {
  const canvas = await page.locator('canvas.stage__canvas').boundingBox();
  if (!canvas) throw new Error('The game canvas has no layout box');
  return { x: canvas.x + canvas.width * 0.6, y: canvas.y + canvas.height * 0.45 };
}

test.describe('touch device', () => {
  test('boots with touch controls and logs no errors', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() !== 'error' && message.type() !== 'warning') return;
      if (EXPECTED_AUTOPLAY_WARNING.test(message.text())) return;
      problems.push(`${message.type()}: ${message.text()}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

    await startGameOnTouch(page);

    await expect(page.getByTestId('touch-stick')).toBeVisible();
    await expect(page.getByTestId('touch-run')).toBeVisible();
    await expect(page.getByTestId('touch-interact')).toBeVisible();
    await expect(page.getByTestId('touch-run')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Left stick move')).toBeVisible();
    await expect(page.getByText('Built by TheBooleanJulian')).toBeVisible();
    await expect(page.getByTestId('hud-grounded')).toHaveText('yes');

    await page.screenshot({ path: 'docs/screenshots/mobile-scene.png' });
    expect(problems).toEqual([]);
  });

  test('pushing the left stick forward moves the player forward', async ({ page }) => {
    await startGameOnTouch(page);
    const stick = await centreOf(page.getByTestId('touch-stick'));
    const before = await readPosition(page);

    const session = (await page.context().newCDPSession(page)) as TouchSession;
    await touchStart(session, [{ x: stick.x, y: stick.y, id: 1 }]);
    // 50 px above the centre is past the dead zone, and beyond the 56 px radius it clamps to full.
    await touchMove(session, [{ x: stick.x, y: stick.y - 50, id: 1 }]);
    await page.waitForTimeout(1500);
    await touchEnd(session);

    const after = await readPosition(page);
    // The camera starts behind the player looking toward -Z, so forward is -Z.
    expect(before.z - after.z).toBeGreaterThan(1);
    expect(Math.abs(after.x - before.x)).toBeLessThan(0.2);
    await expect(page.getByTestId('hud-grounded')).toHaveText('yes');
  });

  test('the Run button is pressed only while the finger is on it', async ({ page }) => {
    await startGameOnTouch(page);
    const run = await centreOf(page.getByTestId('touch-run'));
    const session = (await page.context().newCDPSession(page)) as TouchSession;

    await touchStart(session, [{ x: run.x, y: run.y, id: 1 }]);
    await expect(page.getByTestId('touch-run')).toHaveAttribute('aria-pressed', 'true');

    await touchEnd(session);
    await expect(page.getByTestId('touch-run')).toHaveAttribute('aria-pressed', 'false');
  });

  test('one finger dragging on the view turns the camera', async ({ page }) => {
    await startGameOnTouch(page);
    const before = await page.getByTestId('hud-camera').innerText();
    const start = await openViewPoint(page);

    const session = (await page.context().newCDPSession(page)) as TouchSession;
    await touchStart(session, [{ x: start.x, y: start.y, id: 1 }]);
    await touchMove(session, [{ x: start.x + 120, y: start.y, id: 1 }]);
    await touchEnd(session);

    await expect(page.getByTestId('hud-camera')).not.toHaveText(before);
  });

  test('pinching with two fingers zooms the camera in', async ({ page }) => {
    await startGameOnTouch(page);
    const before = cameraDistance(await page.getByTestId('hud-camera').innerText());
    const centre = await openViewPoint(page);

    const session = (await page.context().newCDPSession(page)) as TouchSession;
    await touchStart(session, [
      { x: centre.x - 40, y: centre.y, id: 1 },
      { x: centre.x + 40, y: centre.y, id: 2 },
    ]);
    // Fingers moving apart zoom in, so the camera distance should get shorter.
    await touchMove(session, [
      { x: centre.x - 120, y: centre.y, id: 1 },
      { x: centre.x + 120, y: centre.y, id: 2 },
    ]);
    await touchEnd(session);

    await expect
      .poll(async () => cameraDistance(await page.getByTestId('hud-camera').innerText()))
      .toBeLessThan(before);
  });
});
