import { test, expect, type Page, type BrowserContext } from '@playwright/test';

async function loginAs(context: BrowserContext, persona: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`/dev/login/${persona}`);
  await page.waitForURL('**/home');
  return page;
}

test.describe('Party of Honor end-to-end flows', () => {
  test('join by invite link and finish onboarding as the Maid of Honor', async ({ browser }) => {
    const adminContext = await browser.newContext();
    const admin = await loginAs(adminContext, 'alex');

    const teamsRes = await admin.request.get('/api/teams');
    const teams = await teamsRes.json();
    const bridesmaids = teams.find((t: any) => t.name === 'Bridesmaids');
    const channelsRes = await admin.request.get('/api/channels');
    const channels = await channelsRes.json();
    const everyone = channels.find((c: any) => c.name === 'Everyone');

    const inviteRes = await admin.request.post('/api/invites', {
      data: {
        inviteeName: 'New Bridesmaid',
        roleTitle: 'Bridesmaid',
        channelIds: [everyone.id],
        teamIds: [bridesmaids.id],
        isMusicMaster: false,
        isAdmin: false,
      },
    });
    const invite = await inviteRes.json();
    const path = new URL(invite.url).pathname;

    const guestContext = await browser.newContext();
    const guest = await guestContext.newPage();
    await guest.goto(path);
    await expect(guest.getByText('Welcome', { exact: false })).toBeVisible();
    await guest.getByRole('button', { name: 'Get started' }).click();
    await guest.getByLabel('Your name').fill('Jamie Guest');
    await guest.getByRole('button', { name: 'Continue' }).click();
    await guest.getByRole('button', { name: 'Continue' }).click();
    await guest.getByRole('button', { name: 'Finish' }).click();
    await guest.waitForURL('**/home');
    await expect(guest.getByText('Jamie', { exact: false })).toBeVisible();

    await adminContext.close();
    await guestContext.close();
  });

  test('an announcement reaches its audience and not outside it', async ({ browser }) => {
    const adminCtx = await browser.newContext();
    const admin = await loginAs(adminCtx, 'alex');
    await admin.goto('/post');

    await admin.getByPlaceholder('Shuttle times updated').fill('E2E audience test');
    await admin.getByPlaceholder(/Shuttles now run/).fill('Visible to Bridesmaids and Groomsmen only.');
    await admin.getByRole('button', { name: 'Bridesmaids' }).click();
    await admin.getByRole('button', { name: 'Groomsmen' }).click();
    await admin.getByRole('button', { name: 'Post announcement' }).click();
    await admin.waitForURL('**/home');

    const mayaCtx = await browser.newContext();
    const maya = await loginAs(mayaCtx, 'maya');
    await expect(maya.getByText('E2E audience test')).toBeVisible();

    const theoCtx = await browser.newContext();
    const theo = await loginAs(theoCtx, 'theo');
    await expect(theo.getByText('E2E audience test')).toBeVisible();

    const rosaCtx = await browser.newContext();
    const rosa = await loginAs(rosaCtx, 'rosa');
    await expect(rosa.getByText('E2E audience test')).not.toBeVisible();

    for (const ctx of [adminCtx, mayaCtx, theoCtx, rosaCtx]) await ctx.close();
  });

  test('a Groomsmen-only event is hidden from a Bridesmaid', async ({ browser }) => {
    const adminCtx = await browser.newContext();
    const admin = await loginAs(adminCtx, 'alex');
    await admin.goto('/schedule/add');
    await admin.locator('input[placeholder="Shuttle pickup"]').fill('E2E groomsmen golf');
    await admin.locator('input[type="date"]').fill('2027-06-12');
    await admin.getByPlaceholder('3:30 PM').fill('9:00 AM');
    await admin.getByRole('button', { name: 'Groomsmen' }).click();
    await admin.getByRole('button', { name: 'Add event' }).click();
    await admin.waitForURL('**/schedule');

    const mayaCtx = await browser.newContext();
    const maya = await loginAs(mayaCtx, 'maya');
    await maya.goto('/schedule');
    await expect(maya.getByText('E2E groomsmen golf')).not.toBeVisible();

    const theoCtx = await browser.newContext();
    const theo = await loginAs(theoCtx, 'theo');
    await theo.goto('/schedule');
    await expect(theo.getByText('E2E groomsmen golf')).toBeVisible();

    for (const ctx of [adminCtx, mayaCtx, theoCtx]) await ctx.close();
  });

  test('a chat message sent in one context appears in another within a second', async ({ browser }) => {
    const mayaCtx = await browser.newContext();
    const maya = await loginAs(mayaCtx, 'maya');
    const alexCtx = await browser.newContext();
    const alex = await loginAs(alexCtx, 'alex');

    await maya.goto('/chat');
    await maya.getByText('Bridesmaids').click();
    await alex.goto('/chat');
    await alex.getByText('Bridesmaids').click();

    const unique = `E2E realtime ping ${Date.now()}`;
    await maya.getByLabel('Message').fill(unique);
    await maya.getByLabel('Send').click();

    await expect(alex.getByText(unique)).toBeVisible({ timeout: 1000 });

    await mayaCtx.close();
    await alexCtx.close();
  });

  test('marking a task done persists across reload', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await loginAs(ctx, 'theo');
    await page.goto('/tasks');
    await page.getByRole('checkbox', { name: 'Confirm suit pickup times' }).click();
    await page.reload();
    await expect(page.getByText('Confirm suit pickup times')).toHaveClass(/line-through/);
    await ctx.close();
  });

  test('changing the palette repaints another open context without a reload', async ({ browser }) => {
    const adminCtx = await browser.newContext();
    const admin = await loginAs(adminCtx, 'alex');
    const mayaCtx = await browser.newContext();
    const maya = await loginAs(mayaCtx, 'maya');
    await maya.goto('/home');

    await admin.goto('/settings');
    await admin.getByRole('button', { name: /Burgundy/ }).click();
    await admin.getByRole('button', { name: 'Save colors' }).click();

    await maya.waitForFunction(
      () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase() === '#7A2E3F',
      { timeout: 3000 },
    );

    await adminCtx.close();
    await mayaCtx.close();
  });

  test('uploading a floor plan and adding a pin shows it to a member', async ({ browser }) => {
    const adminCtx = await browser.newContext();
    const admin = await loginAs(adminCtx, 'alex');
    await admin.goto('/venue');
    await admin.getByText('Edit layout').click();
    await admin.locator('.relative.rounded-card').first().click({ position: { x: 50, y: 50 } });
    await admin.getByLabel('Name').fill('E2E gift table');
    await admin.getByRole('button', { name: 'Save' }).click();
    await admin.waitForSelector('text=Edit layout');

    const rosaCtx = await browser.newContext();
    const rosa = await loginAs(rosaCtx, 'rosa');
    await rosa.goto('/venue');
    await rosa.getByLabel(/E2E gift table/).click();
    await expect(rosa.getByText('E2E gift table')).toBeVisible();

    await adminCtx.close();
    await rosaCtx.close();
  });
});
