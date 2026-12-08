import { expect, test } from '@playwright/test';

const SAMPLE_CSV = [
  'inform,"inform (v.) 通知、告知\n\n【詞性變化】\ninformation (n.) 資訊\n\n【搭配詞】\ninform someone of something 通知某人某事\n\n【例句】\nPlease inform the manager if you are going to be late. (如果你會遲到，請通知經理。)"',
  'arrive,"arrive (v.) 到達、抵達\n\n【詞性變化】\narrival (n.) 到達\n\n【搭配詞】\narrive at the airport 抵達機場\n\n【例句】\nThe train will arrive at noon. (火車將於中午抵達。)"',
].join('\n');

test.describe('SRS Flash Cards', () => {
  test('shows welcome empty state and opens/closes info modal with TTS settings', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.locator('#empty-state')).toBeVisible();
    await expect(page.locator('#empty-state h1')).toHaveText('歡迎使用 SRS 單字卡');
    await expect(page.locator('#lbl-current')).toHaveText('0');
    await expect(page.locator('#lbl-total')).toHaveText('0');

    await page.locator('#btn-info').click();
    await expect(page.locator('#info-modal')).toBeVisible();

    // Update pronunciation settings and verify persistence
    await page.locator('#btn-accent-uk').click();
    await expect(page.locator('#btn-accent-uk')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#input-tts-rate').fill('1.2');
    await expect(page.locator('#lbl-tts-rate')).toHaveText('1.20x');

    await page.locator('#btn-source-system').click();
    await expect(page.locator('#btn-source-system')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#btn-tts-preview').click();
    await page.locator('#btn-close-info').click();
    await expect(page.locator('#info-modal')).toBeHidden();

    // Reload and verify settings persisted
    await page.reload();
    await page.locator('#btn-info').click();
    await expect(page.locator('#btn-accent-uk')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#lbl-tts-rate')).toHaveText('1.20x');
    await expect(page.locator('#btn-source-system')).toHaveAttribute('aria-pressed', 'true');
  });

  test('imports CSV, flips cards, completes SRS review, and restarts session', async ({ page }) => {
    await page.goto('/');

    await page.locator('#file-input').setInputFiles({
      name: 'toeic-sample.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(SAMPLE_CSV, 'utf-8'),
    });

    await expect(page.locator('#front-word')).toHaveText('inform');
    await expect(page.locator('#lbl-current')).toHaveText('1');
    await expect(page.locator('#lbl-total')).toHaveText('2');

    // Flip first card using Space key
    await page.keyboard.press('Space');
    await expect(page.locator('#back-translation')).toHaveText('inform (v.) 通知、告知');
    await expect(page.locator('#back-derivatives')).toHaveText('information (n.) 資訊');
    await expect(page.locator('#back-collocations')).toHaveText(
      'inform someone of something 通知某人某事'
    );
    await expect(page.locator('#back-example')).toContainText('Please inform the manager');

    // Rate Easy via keyboard "4" -> removes card from queue
    await page.keyboard.press('4');
    await expect(page.locator('#stat-easy')).toHaveText('1');
    await expect(page.locator('#front-word')).toHaveText('arrive');
    await expect(page.locator('#lbl-current')).toHaveText('2');

    // Flip second card by clicking
    await page.locator('#card-front').click();
    await expect(page.locator('#back-translation')).toHaveText('arrive (v.) 到達、抵達');

    // Rate Again -> re-queues card and increments Again stat
    await page.locator('#btn-srs-again').click();
    await expect(page.locator('#stat-again')).toHaveText('1');
    await expect(page.locator('#front-word')).toHaveText('arrive');

    // Flip and rate Easy -> completes session
    await page.locator('#card-front').click();
    await page.locator('#btn-srs-easy').click();

    await expect(page.locator('#empty-state')).toBeVisible();
    await expect(page.locator('#empty-state h1')).toHaveText('🎉 本次學習完成！');
    await expect(page.locator('#sum-again')).toHaveText('1');
    await expect(page.locator('#sum-easy')).toHaveText('2');

    // Restart session
    await page.locator('#btn-restart').click();
    await expect(page.locator('#front-word')).toHaveText('inform');
    await expect(page.locator('#stat-again')).toHaveText('0');
    await expect(page.locator('#stat-easy')).toHaveText('0');
  });
});
