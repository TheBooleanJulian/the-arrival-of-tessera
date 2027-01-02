import { expect, test } from '@playwright/test';
import {
  expectPhotos,
  newGameFromMenu,
  openMenu,
  openPauseMenu,
  skipIntro,
  takePhoto,
  watchForProblems,
} from './helpers';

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

  test('a game saved to Slot 2 from the pause menu can be loaded from Slot 2', async ({ page }) => {
    await newGameFromMenu(page, 'male');
    await takePhoto(page);
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Save Game' }).click();

    await expect(page.getByTestId('slot-panel')).toHaveAttribute('data-mode', 'save');
    await page.getByTestId('slot-save-slot-2').click();
    await expect(page.getByTestId('notice')).toHaveText('Saved to Slot 2.');

    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 30_000 });

    // Quitting wrote a newer autosave, so Continue may not open Slot 2. Load Game does.
    await page.getByRole('button', { name: 'Load Game' }).click();
    await expect(page.getByTestId('slot-row-slot-2')).toContainText('Male presentation');
    await page.getByTestId('slot-load-slot-2').click();
    await expectPhotos(page, 1);
  });

  test('progress survives a reload, through both Continue and Load Game', async ({ page }) => {
    await newGameFromMenu(page);
    await takePhoto(page);
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Save Game' }).click();
    await page.getByTestId('slot-save-slot-2').click();
    await expect(page.getByTestId('notice')).toHaveText('Saved to Slot 2.');

    // One more photograph, so that the autosave and Slot 2 can be told apart.
    await takePhoto(page);
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 30_000 });

    await openMenu(page);
    await page.getByRole('button', { name: 'Continue' }).click();
    await expectPhotos(page, 2);

    await openMenu(page);
    await page.getByRole('button', { name: 'Load Game' }).click();
    await page.getByTestId('slot-load-slot-2').click();
    await expectPhotos(page, 1);
  });

  test('a failed save on quitting keeps the game until the player decides', async ({ page }) => {
    await newGameFromMenu(page);
    await takePhoto(page);
    await page.evaluate(() => {
      const original = Object.getOwnPropertyDescriptor(IDBDatabase.prototype, 'transaction');
      if (!original) throw new Error('IndexedDB has no transaction method');
      Object.assign(window, {
        restoreSaves: () => {
          Object.defineProperty(IDBDatabase.prototype, 'transaction', original);
        },
      });
      IDBDatabase.prototype.transaction = function (stores, mode, options) {
        if (mode === 'readwrite') throw new Error('Test: storage is full');
        const transaction = original.value as IDBDatabase['transaction'];
        return Reflect.apply(transaction, this, [stores, mode, options]);
      };
    });

    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    const dialog = page.getByTestId('quit-dialog');
    await expect(dialog).toContainText('Test: storage is full');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expectPhotos(page, 1);

    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(dialog).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { restoreSaves: () => void }).restoreSaves();
    });
    await page.getByTestId('quit-retry').click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expectPhotos(page, 1);
  });

  test('New Game asks which save to replace when every slot is in use', async ({ page }) => {
    await newGameFromMenu(page);
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 30_000 });
    // Slot 1 and the autosave are taken. Copy the save into the other two slots.
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open('tessera-saves');
          open.onerror = () => reject(new Error('Could not open the saves'));
          open.onsuccess = () => {
            const transaction = open.result.transaction('slots', 'readwrite');
            const slots = transaction.objectStore('slots');
            const first = slots.get('slot-1');
            first.onsuccess = () => {
              for (const slotId of ['slot-2', 'slot-3']) {
                slots.put(
                  { ...(first.result as object), slotId, saveId: `copy-${slotId}` },
                  slotId,
                );
              }
            };
            transaction.oncomplete = () => {
              open.result.close();
              resolve();
            };
          };
        }),
    );

    await page.getByRole('button', { name: 'New Game' }).click();
    await page.getByTestId('presentation-male').click();
    const panel = page.getByTestId('slot-panel');
    await expect(panel).toHaveAttribute('data-mode', 'new');
    await page.getByTestId('slot-replace-slot-3').click();
    await page.getByTestId('slot-confirm-slot-3').click();
    await expect(page.getByTestId('dev-hud')).toBeVisible({ timeout: 30_000 });

    await openMenu(page);
    await page.getByRole('button', { name: 'Load Game' }).click();
    await expect(page.getByTestId('slot-row-slot-3')).toContainText('Male presentation');
    await expect(page.getByTestId('slot-row-slot-2')).toContainText('Female presentation');
  });

  test('the slot panel takes the focus, keeps it and gives it back', async ({ page }) => {
    await newGameFromMenu(page);
    await openPauseMenu(page);
    await page.getByRole('button', { name: 'Save Game' }).click();
    const panel = page.getByTestId('slot-panel');
    await expect(page.getByTestId('slot-save-slot-2')).toBeEnabled();

    const focusIsOutside = () =>
      page.evaluate(() => {
        const active = document.activeElement;
        // The browser's own controls are reached as the body. Nothing else on the page may be.
        return active !== document.body && active?.closest('dialog[open]') === null;
      });
    expect(await panel.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      expect(await focusIsOutside()).toBe(false);
    }

    // Asking to confirm swaps the buttons. The focus must not be lost with the old one.
    await page.getByTestId('slot-replace-slot-1').press('Enter');
    await expect(page.getByTestId('slot-confirm-slot-1')).toBeVisible();
    expect(await panel.evaluate((element) => element.contains(document.activeElement))).toBe(true);

    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Resume' })).toHaveCount(0);
    await expect(page.getByTestId('interaction-prompt')).toBeVisible();

    await openMenu(page);
    await page.getByRole('button', { name: 'Load Game' }).click();
    await expect(page.getByTestId('slot-load-slot-1')).toBeEnabled();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Continue' })).toBeFocused();
  });

  test('Escape leaves the presentation question only until a choice is made', async ({ page }) => {
    await openMenu(page);
    await page.getByRole('button', { name: 'New Game' }).click();
    await expect(page.getByTestId('presentation-picker')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('presentation-picker')).toHaveCount(0);

    await page.getByRole('button', { name: 'New Game' }).click();
    await page.getByTestId('presentation-female').evaluate(async (button: HTMLElement) => {
      button.click();
      await new Promise((resolve) => setTimeout(resolve));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    });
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
