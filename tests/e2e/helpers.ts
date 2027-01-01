import { expect, type Page } from '@playwright/test';

/**
 * Chrome blocks audio until a user gesture. The splash plays its jingle only after one, so this
 * warning is expected on load and is not a fault. Every other error or warning still fails the test.
 */
export const EXPECTED_AUTOPLAY_WARNING = /AudioContext was not allowed to start/;

/** Parses "x, y, z" from the HUD position row. */
export async function readPosition(page: Page): Promise<{ x: number; y: number; z: number }> {
  const text = await page.getByTestId('hud-position').innerText();
  const [x, y, z] = text.split(',').map((part) => Number.parseFloat(part));
  if (x === undefined || y === undefined || z === undefined || [x, y, z].some(Number.isNaN)) {
    throw new Error(`Could not parse player position: "${text}"`);
  }
  return { x, y, z };
}

/**
 * The shared splash runs first and any key, tap or click skips it. Input is only enabled once the
 * splash is gone, so tests wait for the HUD, which appears at that point.
 */
export async function startGame(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForSelector('canvas.stage__canvas');
  // Before the splash ends, the HUD (and so the game's UI) must not be shown.
  await expect(page.getByTestId('dev-hud')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud-fps')).not.toHaveText(/^0 fps$/);
}

/** Touch version of `startGame`: a tap on the view skips the splash. */
export async function startGameOnTouch(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForSelector('canvas.stage__canvas');
  await expect(page.getByTestId('dev-hud')).toHaveCount(0);
  const canvas = await page.locator('canvas.stage__canvas').boundingBox();
  if (!canvas) throw new Error('The game canvas has no layout box');
  await page.touchscreen.tap(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
  await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud-fps')).not.toHaveText(/^0 fps$/);
}

/** The minimal CDP session surface used to send raw touch events. */
export interface TouchSession {
  send(method: string, params?: object): Promise<unknown>;
}

export interface TouchPoint {
  readonly x: number;
  readonly y: number;
  readonly id: number;
}

/** Sends touch events through CDP, so the browser produces real touch pointer events. */
export async function touchStart(session: TouchSession, points: TouchPoint[]): Promise<void> {
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
}

export async function touchMove(session: TouchSession, points: TouchPoint[]): Promise<void> {
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points });
}

export async function touchEnd(session: TouchSession): Promise<void> {
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
