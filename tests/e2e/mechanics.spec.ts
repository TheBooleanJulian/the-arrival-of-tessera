import { expect, test } from '@playwright/test';
import { readPosition, startGame, watchForProblems } from './helpers';

test.describe('talking, photographing and the phone', () => {
  test('the guide offers a conversation, and it holds the player still until closed', async ({
    page,
  }) => {
    const problems = watchForProblems(page);
    await startGame(page);
    await expect(page.getByTestId('interaction-prompt')).toHaveText('E: Talk to the guide');
    const before = await readPosition(page);

    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('dialogue-box')).toContainText('Placeholder conversation');

    await page.keyboard.down('KeyW');
    await page.waitForTimeout(800);
    await page.keyboard.up('KeyW');
    const during = await readPosition(page);
    expect(Math.abs(during.z - before.z)).toBeLessThan(0.05);

    await page.getByTestId('dialogue-option-leave').click();
    await expect(page.getByTestId('dialogue-box')).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('the camera photographs the instrument, and the journal records it', async ({ page }) => {
    await startGame(page);

    await page.keyboard.press('KeyQ');
    await expect(page.getByTestId('phone-panel')).toHaveAttribute('data-mode', 'camera');
    await expect(page.getByTestId('camera-frame')).toBeVisible();

    await page.getByTestId('phone-shutter').click();
    await expect(page.getByTestId('phone-photo-count')).toHaveText('1 photograph taken');
    await expect(page.getByTestId('phone-message')).toHaveText('Photographed the instrument.');

    await page.getByTestId('phone-tab-journal').click();
    await expect(page.getByTestId('journal-entry')).toHaveCount(1);
    await expect(page.getByTestId('journal-entry')).toContainText(
      'Instrument reading (placeholder)',
    );
    await expect(page.getByTestId('journal-entry')).toContainText('Interpretation');

    await page.getByTestId('phone-close').click();
    await expect(page.getByTestId('phone-panel')).toHaveCount(0);
  });
});
