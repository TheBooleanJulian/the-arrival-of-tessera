import { expect, test } from '@playwright/test';
import { newGameFromMenu, openPauseMenu, skipIntro, watchForProblems } from './helpers';

test.describe('main menu and screen flow (shared TBJ shell)', () => {
  test.beforeEach(async ({ page }) => {
    await skipIntro(page);
  });

  test('the main menu shows the title, the version and the footer, and logs no errors', async ({
    page,
  }) => {
    const problems = watchForProblems(page);
    await page.goto('/');
    await page.keyboard.press('Space');

    await expect(page.getByRole('button', { name: 'New Game' })).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByRole('heading', { level: 1, name: 'The Arrival of Tessera' }),
    ).toBeVisible();
    await expect(page.locator('#tbj-shell .tbj-version')).toHaveText(/^v0\.3\.0/);
    await expect(page.locator('#tbj-shell .tbj-foot')).toContainText('Built by TheBooleanJulian');
    await expect(page.getByTestId('menu-backdrop')).toBeVisible();
    await expect(page.getByTestId('dev-hud')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Load Game' })).toBeVisible();
    // The splash covers the menu until it ends. A click that can land on the button means it has gone.
    await page.getByRole('button', { name: 'New Game' }).click({ trial: true });
    // The splash's logo fades out after its cover has gone. Let it finish before the picture is taken.
    await page.waitForTimeout(1500);

    await page.screenshot({ path: 'docs/screenshots/main-menu.png' });
    expect(problems).toEqual([]);
  });

  test('New Game asks how Joey is portrayed, then starts play', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Space');
    await page.getByRole('button', { name: 'New Game' }).click();

    const picker = page.getByTestId('presentation-picker');
    await expect(picker).toBeVisible();
    await expect(picker).toContainText('Choose Joey');
    await page.getByTestId('presentation-male').click();

    await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
    await expect(picker).toHaveCount(0);
    await expect(page.getByTestId('interaction-prompt')).toHaveText('E: Talk to the guide');
  });

  test('Back from the presentation question returns to the main menu', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Space');
    await page.getByRole('button', { name: 'New Game' }).click();
    await expect(page.getByTestId('presentation-picker')).toBeVisible();

    await page.getByTestId('presentation-cancel').click();

    await expect(page.getByTestId('presentation-picker')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'New Game' })).toBeVisible();
    await expect(page.getByTestId('dev-hud')).toHaveCount(0);
  });

  test('Escape pauses the game, and Resume carries on', async ({ page }) => {
    await newGameFromMenu(page);
    await openPauseMenu(page);

    await page.getByRole('button', { name: 'Resume' }).click();

    await expect(page.getByRole('button', { name: 'Resume' })).toHaveCount(0);
    await expect(page.getByTestId('dev-hud')).toBeVisible();
  });

  test('a game saved from the pause menu can be continued from the main menu', async ({ page }) => {
    await newGameFromMenu(page, 'male');
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Save Game' }).click();

    await expect(page.getByTestId('slot-panel')).toHaveAttribute('data-mode', 'save');
    await page.getByTestId('slot-save-slot-2').click();
    await expect(page.getByTestId('notice')).toHaveText('Saved to Slot 2.');

    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  });

  test('Load Game lists the saves on this device and opens one', async ({ page }) => {
    await newGameFromMenu(page);
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(page.getByRole('button', { name: 'Load Game' })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Load Game' }).click();
    await expect(page.getByTestId('slot-panel')).toHaveAttribute('data-mode', 'load');
    await expect(page.getByTestId('slot-row-slot-1')).toContainText('Female presentation');
    await page.getByTestId('slot-load-slot-1').click();

    await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });
  });
});
