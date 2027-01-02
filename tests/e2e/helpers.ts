import { expect, type Page } from '@playwright/test';

/**
 * Chrome blocks audio until a user gesture. The shared splash plays its jingle only after one, so this
 * warning is expected on load and is not a fault. Every other error or warning still fails the test.
 */
export const EXPECTED_AUTOPLAY_WARNING = /AudioContext was not allowed to start/;

/** Collects console errors, warnings and uncaught exceptions. A test fails if any are returned. */
export function watchForProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return;
    if (EXPECTED_AUTOPLAY_WARNING.test(message.text())) return;
    problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

/** Parses "x, y, z" from the HUD position row. */
export async function readPosition(page: Page): Promise<{ x: number; y: number; z: number }> {
  const text = await page.getByTestId('hud-position').innerText();
  const [x, y, z] = text.split(',').map((part) => Number.parseFloat(part));
  if (x === undefined || y === undefined || z === undefined || [x, y, z].some(Number.isNaN)) {
    throw new Error(`Could not parse player position: "${text}"`);
  }
  return { x, y, z };
}

/** Waits until the game is running: the development HUD is up and the loop is stepping. */
async function waitForPlay(page: Page): Promise<void> {
  await page.waitForSelector('canvas.stage__canvas');
  await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud-fps')).not.toHaveText(/^0 fps$/);
}

/**
 * Opens the game in the shell's test mode (`?test`): no splash, no menu and no intro, and a new game
 * starts at once. Most gameplay tests use this, so they do not depend on the menu.
 */
export async function startGame(page: Page): Promise<void> {
  await page.goto('/?test');
  await waitForPlay(page);
}

/** Touch tests use the same test-mode start. The device's touch controls appear once it is running. */
export async function startGameOnTouch(page: Page): Promise<void> {
  await startGame(page);
}

/**
 * Stops the first-play intro cards from appearing. The shell stores that it has been shown in
 * localStorage, so tests that begin from the menu set the flag before the page loads.
 */
export async function skipIntro(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem('tbj.the-arrival-of-tessera.intro', 'true');
  });
}

/** The splash swallows every key until it has faded out, after the menu can already be clicked. */
async function waitForSplashToEnd(page: Page): Promise<void> {
  const splash = page.getByRole('dialog', { name: 'TheBooleanJulian', exact: true });
  await expect(splash).toHaveCount(0, { timeout: 30_000 });
}

/**
 * Goes from a fresh page through the splash and main menu to a running new game. The splash gives way
 * to the menu once the game has loaded. A key press skips it; the menu button then waits for the
 * splash to leave the screen.
 */
export async function newGameFromMenu(page: Page, presentation: 'female' | 'male' = 'female') {
  await skipIntro(page);
  await page.goto('/');
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'New Game' }).click();
  await page.getByTestId(`presentation-${presentation}`).click();
  await waitForPlay(page);
  await waitForSplashToEnd(page);
}

/** The shell's pause menu, opened with Escape. Waits until its Resume button is showing. */
export async function openPauseMenu(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
}

/** Opens the site as a returning player and waits for the main menu. */
export async function openMenu(page: Page): Promise<void> {
  await page.goto('/');
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Load Game' })).toBeVisible({ timeout: 30_000 });
  await waitForSplashToEnd(page);
}

/** Takes one photograph of the instrument, which makes progress that a save can be recognised by. */
export async function takePhoto(page: Page): Promise<void> {
  await page.keyboard.press('KeyQ');
  await page.getByTestId('phone-shutter').click();
  await expect(page.getByTestId('phone-message')).toHaveText('Photographed the instrument.');
  await page.getByTestId('phone-close').click();
  await expect(page.getByTestId('phone-panel')).toHaveCount(0);
}

/** Checks the restored progress: the number of photographs, and the evidence in the journal. */
export async function expectPhotos(page: Page, count: number): Promise<void> {
  await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press('KeyQ');
  await expect(page.getByTestId('phone-photo-count')).toHaveText(
    `${count} ${count === 1 ? 'photograph' : 'photographs'} taken`,
  );
  await page.getByTestId('phone-tab-journal').click();
  await expect(page.getByTestId('journal-entry')).toHaveCount(count > 0 ? 1 : 0);
  await page.getByTestId('phone-close').click();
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
