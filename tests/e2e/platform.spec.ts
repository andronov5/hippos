import { test, expect } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-ignore Backend intentionally uses native Node ES modules.
import { createApp } from '../../server/app.mjs';

let appServer: any;
let database: any;
let directory: string;
const codes = new Map<string, string>();
test.beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), 'lerabyte-e2e-'));
  const { app, db } = createApp({
    coursePath: false,
    databasePath: join(directory, 'lab.sqlite'),
    origin: 'http://127.0.0.1:4173',
    adminEmail: 'owner@example.com',
    sendCode: async (email: string, code: string) => codes.set(email, code),
    rateLimitOptions: { skip: () => true },
  });
  database = db;
  appServer = app.listen(4173, '127.0.0.1');
  await new Promise((resolve) => appServer.once('listening', resolve));
});
test.afterAll(async () => {
  await new Promise<void>((resolve) => appServer.close(resolve));
  database.close();
  rmSync(directory, { recursive: true, force: true });
});

test('mobile application, pending gate, approval, learning, feedback, and admin editing', async ({
  browser,
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Lerabyte Lab (Beta)' })).toBeVisible();
  const mentor = page.getByRole('region', { name: 'Hi, lerabyte here!' });
  await expect(mentor.getByRole('img', { name: 'Lera Andronova' })).toBeVisible();
  await expect(mentor.getByText(/personally mentor each of you/)).toBeVisible();
  await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('link', { name: 'Apply now', exact: true }).click();
  await expect(page).toHaveURL(/\/apply$/);
  await expect(page.getByRole('heading', { name: 'Beta application' })).toBeVisible();
  await expect(page.getByLabel('What would you like to build or learn?')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: 'test-results/apply-mobile.png', fullPage: true });
  await page.getByLabel('Your name', { exact: true }).fill('Test Builder');
  await page.getByLabel('Email address', { exact: true }).fill('builder@example.com');
  await page.getByLabel('How much Python have you used?').selectOption('basics');
  await page
    .getByLabel('What would you like to build or learn?')
    .fill('A machine learning project to estimate bike rental duration.');
  await page
    .getByLabel('How could the group help you?')
    .fill('I’d like help choosing an evaluation metric.');
  await page.getByLabel('When could you meet each week?').fill('Saturday mornings');
  await page.getByLabel('I can commit').check();
  await page.getByLabel('I’ve read the privacy notice').check();
  await page.getByRole('button', { name: 'Send my application' }).click();
  await expect(page.getByRole('heading', { name: 'Application received' })).toBeVisible();
  await page.getByRole('link', { name: 'Check application status' }).click();
  await page.getByLabel('Email address', { exact: true }).fill('builder@example.com');
  await page.getByRole('button', { name: 'Email me a sign-in code' }).click();
  await expect(page.getByLabel('Six-digit code')).toBeVisible();
  await page.getByLabel('Six-digit code').fill(codes.get('builder@example.com')!);
  await page.getByRole('button', { name: 'Open my lab' }).click();
  await expect(page.getByRole('heading', { name: 'Your application is in.' })).toBeVisible();
  await page.goto('/learn/lesson/1-1');
  await expect(page).toHaveURL(/\/application$/);

  const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const admin = await adminContext.newPage();
  await admin.goto('http://127.0.0.1:4173/signin');
  await admin.getByLabel('Email address', { exact: true }).fill('owner@example.com');
  await admin.getByRole('button', { name: 'Email me a sign-in code' }).click();
  await expect(admin.getByLabel('Six-digit code')).toBeVisible();
  await admin.getByLabel('Six-digit code').fill(codes.get('owner@example.com')!);
  await admin.getByRole('button', { name: 'Open my lab' }).click();
  await admin.getByRole('link', { name: 'Admin', exact: true }).click();
  await admin.locator('.admin-application summary').click();
  await expect(admin.getByText('I’d like help choosing an evaluation metric.')).toBeVisible();
  await admin.getByLabel('Application status', { exact: true }).selectOption('approved');
  await admin.getByRole('button', { name: 'Save status' }).click();
  await expect(admin.getByText('Application status saved.')).toBeVisible();
  await admin.screenshot({ path: 'test-results/admin-desktop.png', fullPage: true });

  await page.getByRole('button', { name: 'Refresh status' }).click();
  await page.getByRole('link', { name: 'Go to my learning' }).click();
  await expect(page.getByRole('heading', { name: /Welcome back, Test/ })).toBeVisible();
  await page.screenshot({ path: 'test-results/dashboard-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'test-results/dashboard-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Start learning' }).click();
  await page.getByLabel('The number written in the image', { exact: true }).check();
  await page.getByRole('button', { name: 'Check answers' }).click();
  await expect(page.getByText('Nice work. This lesson is complete.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/lesson-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'My project', exact: true }).click();
  const milestone = page.locator('#week-1');
  await milestone
    .getByLabel('Link to your project or notebook')
    .fill('https://example.com/my-notebook');
  await milestone
    .getByLabel('Your reflection')
    .fill('I defined the prediction target and chose a public dataset with a suitable license.');
  await milestone.getByRole('button', { name: 'Submit milestone' }).click();
  await expect(milestone.getByRole('link', { name: 'Open submitted work' })).toBeVisible();
  await admin.reload();
  await admin.getByRole('tab', { name: /Project reviews/ }).click();
  await admin
    .getByLabel('Your feedback')
    .fill('Your target is clear. Add a simple baseline and describe how you will split the data.');
  await admin.getByLabel('Review result').selectOption('revision_requested');
  await admin.getByRole('button', { name: 'Save feedback' }).click();
  await expect(admin.getByRole('heading', { name: 'Nothing waiting for feedback' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Your target is clear. Add a simple baseline')).toBeVisible();
  await admin.getByRole('tab', { name: 'Lessons', exact: true }).click();
  await admin
    .getByLabel('Written lesson')
    .fill(
      'This is an edited lesson guide from the admin. It explains features, targets, and how a model learns from examples.',
    );
  await admin.getByRole('button', { name: 'Save lesson', exact: true }).click();
  await expect(admin.getByText('Lesson saved.', { exact: true })).toBeVisible();
  await page.goto('/learn/lesson/1-1');
  await expect(
    page.getByText('This is an edited lesson guide from the admin.', { exact: false }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await adminContext.close();
});

test('public navigation, resource search, sample lesson and desktop layout', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Lerabyte Lab (Beta)' })).toBeVisible();
  const replay = page.getByRole('button', { name: 'Replay introduction' });
  await replay.click();
  await expect(page.getByRole('link', { name: 'Apply now', exact: true })).toBeEnabled();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toBeHidden();
  await expect(page.locator('.community-wave')).toBeVisible();
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('link', { name: 'Curriculum', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Curriculum' })).toBeVisible();
  await page.getByRole('link', { name: 'Try a sample lesson' }).click();
  await page.getByRole('button', { name: 'B The rental duration in minutes' }).click();
  await expect(
    page.getByText('Exactly. Duration is the numerical answer', { exact: false }),
  ).toBeVisible();
  await page.goto('/resources');
  await page.getByRole('textbox', { name: 'Search resources' }).fill('precision');
  await expect(page.locator('.resource-card')).toHaveCount(1);
  await expect(
    page.getByRole('heading', { name: 'Accuracy, precision, and recall' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Search resources' }).fill('nothing-here');
  await expect(page.getByRole('heading', { name: 'No readings found' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.resource-card')).toHaveCount(7);
  await page.goto('/#apply');
  await expect(page).toHaveURL(/\/apply$/);
  await expect(page.getByLabel('How could the group help you?')).toBeVisible();
  await page.screenshot({ path: 'test-results/apply-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Apply now', exact: true })).toBeVisible();
});

test('import a private course, follow an exercise link, skip empty videos and resume', async ({
  page,
}) => {
  await page.goto('/signin');
  await page.getByLabel('Email address', { exact: true }).fill('owner@example.com');
  await page.getByRole('button', { name: 'Email me a sign-in code' }).click();
  await expect(page.getByLabel('Six-digit code')).toBeVisible();
  await page.getByLabel('Six-digit code').fill(codes.get('owner@example.com')!);
  await page.getByRole('button', { name: 'Open my lab' }).click();
  await page.getByRole('link', { name: 'Admin', exact: true }).click();
  await page.getByRole('tab', { name: 'Lessons', exact: true }).click();
  const pack = {
    version: 1,
    title: 'Demo course',
    weeks: ['First week'],
    images: {},
    downloads: {},
    items: [
      {
        week: 1,
        id: 'intro',
        kind: 'article',
        title: 'Getting started',
        pages: [
          { title: 'Introduction', blocks: [{ type: 'p', text: 'First page' }] },
          {
            title: 'Exercise',
            blocks: [
              {
                type: 'lab',
                title: 'Choose a number',
                mode: 'choose',
                options: ['One', 'Two'],
                answer: 1,
                why: 'The second option is two.',
              },
            ],
          },
        ],
      },
      {
        week: 1,
        id: 'recording',
        kind: 'video',
        title: 'Recording',
        pages: [{ title: 'Video', blocks: [] }],
      },
      {
        week: 1,
        id: 'wrap',
        kind: 'article',
        title: 'Wrap up',
        pages: [{ title: 'Last page', blocks: [] }],
      },
    ],
  };
  await page.getByLabel('Course JSON').setInputFiles({
    name: 'demo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(pack)),
  });
  await page.getByRole('button', { name: 'Import course' }).click();
  await expect(page.getByText('Course imported.')).toBeVisible();
  await page.goto('/learn');
  await expect(page.getByText('0 of 2 complete')).toBeVisible();
  await page.getByRole('button', { name: 'Videos', exact: true }).click();
  await page.getByRole('link', { name: /Recording/ }).click();
  await expect(page.getByText('Video coming soon')).toBeVisible();
  await page.getByRole('link', { name: 'Lessons', exact: true }).click();
  await page.getByRole('button', { name: 'Activities', exact: true }).click();
  await page.getByRole('link', { name: /Choose a number/ }).click();
  await page.getByRole('button', { name: 'Two', exact: true }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText(/The second option is two/)).toBeVisible();
  await page.getByRole('button', { name: 'Finish & continue' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Wrap up' })).toBeVisible();
  await page.goto('/learn');
  await expect(page.getByText('1 of 2 complete')).toBeVisible();
  await page.getByRole('link', { name: 'Continue learning' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Wrap up' })).toBeVisible();
});
