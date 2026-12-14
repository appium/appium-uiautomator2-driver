import type {Browser} from 'webdriverio';

const ALERT_BUTTON_IDS = ['android:id/button1', 'android:id/aerr_wait'];

/**
 * Dismisses a blocking system alert when present. Uses a short implicit wait.
 */
export async function dismissSystemAlertIfPresent(driver: Browser): Promise<boolean> {
  await driver.setTimeout({implicit: 500});
  try {
    for (const btnId of ALERT_BUTTON_IDS) {
      const buttons = await driver.$$(`id=${btnId}`);
      if (await buttons.length) {
        await buttons[0].click();
        return true;
      }
    }
    return false;
  } finally {
    await driver.setTimeout({implicit: process.env.CI ? 30000 : 5000});
  }
}
