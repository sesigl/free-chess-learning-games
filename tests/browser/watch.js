import { test as base, expect } from '@playwright/test';

/** Every test fails when a page has an error, a missing file or a request to another server. */
export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const problems = [];
    const own = new URL(baseURL).origin;
    page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
    page.on('console', (message) => message.type() === 'error' && problems.push(`console: ${message.text()}`));
    page.on(
      'response',
      (response) => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`),
    );
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.origin !== own) problems.push(`other server: ${request.url()}`);
    });
    await use(page);
    expect(problems).toEqual([]);
  },
});
export { expect };

/** Opens the play page of a game and waits until the game is ready. */
export async function openGame(page, address) {
  await page.goto(address);
  await page.waitForSelector('[data-ready]', { state: 'attached' });
}
