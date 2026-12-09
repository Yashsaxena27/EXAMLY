import { expect, test } from '@playwright/test';

function attachErrorCollectors(page) {
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  return { pageErrors, consoleErrors };
}

function parseTimerSeconds(timerText) {
  const match = timerText.trim().match(/^(\d{2}):(\d{2})$/);
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

test.describe('EXAMLY End-to-End Browser Verification', () => {
  test('full student registration, exam lifecycle, answer isolation, timer persistence, mobile layout, result review, and history', async ({
    page,
  }) => {
    const { pageErrors, consoleErrors } = attachErrorCollectors(page);
    const studentEmail = `student.e2e.${Date.now()}@example.com`;
    const studentPassword = 'StudentPass123!';

    // 1. Register student
    await page.goto('/register');
    await page.getByLabel('Full name').fill('E2E Student');
    await page.getByLabel('Email address').fill(studentEmail);
    await page.getByLabel('Password', { exact: true }).fill(studentPassword);
    await page.getByLabel('Confirm password').fill(studentPassword);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('heading', { name: /Welcome back, E2E Student/i })
    ).toBeVisible();

    // 2. Logout and verify duplicate registration & invalid login negative cases
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/register');
    await page.getByLabel('Full name').fill('Duplicate Student');
    await page.getByLabel('Email address').fill(studentEmail);
    await page.getByLabel('Password', { exact: true }).fill(studentPassword);
    await page.getByLabel('Confirm password').fill(studentPassword);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('alert')).toContainText(/already exists/i);

    await page.goto('/login');
    await page.getByLabel('Email address').fill(studentEmail);
    await page.getByLabel('Password', { exact: true }).fill('WrongPassword999!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText(/Invalid email or password/i);

    // 3. Log in with valid credentials
    await page.getByLabel('Password', { exact: true }).fill(studentPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // 4. Start examination and inspect /api/exams/start payload for zero answer leakage
    const startResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/exams/start') && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Start Examination' }).click();
    const startResponse = await startResponsePromise;
    expect(startResponse.status()).toBe(201);
    const startPayloadText = await startResponse.text();
    expect(startPayloadText).not.toContain('correctOptionIndex');
    expect(startPayloadText).not.toContain('explanation');

    await expect(page).toHaveURL(/\/exam\/[a-f0-9]{24}$/);
    const attemptId = page.url().split('/').pop();

    // 5. Verify 10 questions in navigator & Question 1 of 10
    await expect(page.getByText('Question 1 of 10')).toBeVisible();
    for (let i = 1; i <= 10; i += 1) {
      await expect(
        page.getByRole('button', { name: new RegExp(`^Question ${i},`) })
      ).toBeVisible();
    }

    // 6. Answer Q1, navigate Next to Q2, answer Q2, navigate Previous back to Q1
    const q1SavePromise = page.waitForResponse(
      (res) => res.url().includes('/answers') && res.request().method() === 'PATCH'
    );
    await page.getByRole('radio').nth(1).click();
    const q1SaveRes = await q1SavePromise;
    expect(q1SaveRes.status()).toBe(200);
    expect(await q1SaveRes.text()).not.toContain('correctOptionIndex');
    await expect(page.getByText('Saved')).toBeVisible();

    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText('Question 2 of 10')).toBeVisible();

    const q2SavePromise = page.waitForResponse(
      (res) => res.url().includes('/answers') && res.request().method() === 'PATCH'
    );
    await page.getByRole('radio').nth(2).click();
    await q2SavePromise;
    await expect(page.getByText('2 / 10 answered')).toBeVisible();

    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(page.getByText('Question 1 of 10')).toBeVisible();
    await expect(page.getByRole('radio').nth(1)).toHaveAttribute(
      'aria-checked',
      'true'
    );

    // 7. Capture timer, wait briefly, reload page, verify restored answers & non-reset timer
    const timerLocator = page.locator('header [aria-live="polite"]');
    const beforeReloadSeconds = parseTimerSeconds(await timerLocator.innerText());
    expect(beforeReloadSeconds).toBeGreaterThan(500);
    await page.waitForTimeout(1500);

    await page.reload();
    await expect(page.getByText('Question 1 of 10')).toBeVisible();
    await expect(page.getByRole('radio').nth(1)).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await expect(page.getByText('2 / 10 answered')).toBeVisible();

    const afterReloadSeconds = parseTimerSeconds(await timerLocator.innerText());
    expect(afterReloadSeconds).toBeLessThanOrEqual(beforeReloadSeconds);
    expect(afterReloadSeconds).toBeGreaterThan(0);

    // 8. Verify mobile responsiveness and collapsible question navigator
    await page.setViewportSize({ width: 390, height: 844 });
    const noHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noHorizontalOverflow).toBe(true);

    await page.getByRole('button', { name: 'Toggle question navigator' }).click();
    await expect(page.getByText(/Question Navigator \(2\/10 answered\)/i)).toBeVisible();
    await page.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByText('Question 2 of 10')).toBeVisible();
    await expect(page.getByRole('radio').nth(2)).toHaveAttribute(
      'aria-checked',
      'true'
    );

    await page.setViewportSize({ width: 1280, height: 800 });

    // 9. Submit exam with confirmation dialog
    await page.getByRole('button', { name: 'Submit Exam', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/answered 2 of 10 questions/i);
    await dialog.getByRole('button', { name: 'Submit Examination' }).click();

    // 10. Verify Result Page & detailed question review
    await expect(page).toHaveURL(new RegExp(`/exam/${attemptId}/result$`));
    await expect(page.getByRole('heading', { name: 'Examination Result' })).toBeVisible();
    await expect(page.getByText('Detailed Question Review')).toBeVisible();
    await expect(page.getByText('Explanation:').first()).toBeVisible();

    // 11. Re-visiting /exam/:attemptId after submission redirects to result (no duplicate submit)
    await page.goto(`/exam/${attemptId}`);
    await expect(page).toHaveURL(new RegExp(`/exam/${attemptId}/result$`));

    // 12. Open Attempt History
    await page.getByRole('link', { name: 'History', exact: true }).click();
    await expect(page).toHaveURL(/\/history$/);
    await expect(page.getByText('Submitted').first()).toBeVisible();
    await page.getByRole('link', { name: 'View Result' }).first().click();
    await expect(page).toHaveURL(new RegExp(`/exam/${attemptId}/result$`));

    expect(pageErrors).toEqual([]);
    // Only expected errors? There were 2 negative checks (duplicate register 409 & invalid login 401),
    // which browser logs as resource status errors in Chromium console; verify no unexpected page errors occurred.
    expect(consoleErrors.every((msg) => /401|409/.test(msg))).toBe(true);
  });

  test('enforces ownership, role authorization, expired exam auto-submission, and single-origin API 404', async ({
    browser,
    request,
  }) => {
    // Student A creates and submits an attempt
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    const emailA = `ownera.${Date.now()}@example.com`;

    await pageA.goto('/register');
    await pageA.getByLabel('Full name').fill('Owner A');
    await pageA.getByLabel('Email address').fill(emailA);
    await pageA.getByLabel('Password', { exact: true }).fill('Pass12345!');
    await pageA.getByLabel('Confirm password').fill('Pass12345!');
    await pageA.getByRole('button', { name: 'Create account' }).click();
    await expect(pageA).toHaveURL(/\/dashboard$/);

    await pageA.getByRole('button', { name: 'Start Examination' }).click();
    await expect(pageA).toHaveURL(/\/exam\/[a-f0-9]{24}$/);
    const attemptAId = pageA.url().split('/').pop();

    // Student B registers in separate browser context
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    const emailB = `studentb.${Date.now()}@example.com`;

    await pageB.goto('/register');
    await pageB.getByLabel('Full name').fill('Student B');
    await pageB.getByLabel('Email address').fill(emailB);
    await pageB.getByLabel('Password', { exact: true }).fill('Pass12345!');
    await pageB.getByLabel('Confirm password').fill('Pass12345!');
    await pageB.getByRole('button', { name: 'Create account' }).click();
    await expect(pageB).toHaveURL(/\/dashboard$/);

    // Student B cannot access Student A's attempt or result
    await pageB.goto(`/exam/${attemptAId}`);
    await expect(pageB.getByRole('alert')).toContainText(/not authorized/i);

    await pageB.goto(`/exam/${attemptAId}/result`);
    await expect(pageB.getByRole('alert')).toContainText(/not authorized/i);

    // Student B cannot access Admin routes
    await pageB.goto('/admin');
    await expect(pageB).toHaveURL(/\/dashboard$/);

    // Student B starts own exam, then expires server-side -> reload auto-submits and shows result
    await pageB.getByRole('button', { name: 'Start Examination' }).click();
    await expect(pageB).toHaveURL(/\/exam\/[a-f0-9]{24}$/);
    const attemptBId = pageB.url().split('/').pop();

    const expireRes = await request.post(`/__e2e__/expire-attempt/${attemptBId}`);
    expect(expireRes.ok()).toBe(true);

    await pageB.reload();
    await expect(pageB).toHaveURL(new RegExp(`/exam/${attemptBId}/result$`));
    await expect(pageB.getByRole('heading', { name: 'Examination Result' })).toBeVisible();

    // Unauthenticated user redirected to /login
    const ctxAnon = await browser.newContext();
    const pageAnon = await ctxAnon.newPage();
    await pageAnon.goto('/dashboard');
    await expect(pageAnon).toHaveURL(/\/login$/);

    // Unknown /api route returns JSON 404 rather than HTML SPA
    const api404 = await request.get('/api/unknown-route-check');
    expect(api404.status()).toBe(404);
    expect(api404.headers()['content-type']).toContain('application/json');

    await ctxA.close();
    await ctxB.close();
    await ctxAnon.close();
  });

  test('admin login, dashboard metrics, and full question CRUD workflow', async ({
    page,
  }) => {
    const { pageErrors, consoleErrors } = attachErrorCollectors(page);

    await page.goto('/login');
    await page.getByLabel('Email address').fill('admin-e2e@examly.test');
    await page.getByLabel('Password', { exact: true }).fill('AdminE2EPassword123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Admin Overview' })).toBeVisible();

    await page.getByRole('link', { name: 'Question Bank', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/questions$/);

    // Add question
    const uniqueText = `E2E Created Question ${Date.now()}?`;
    await page.getByRole('button', { name: 'Add Question' }).click();
    const modal = page.getByRole('dialog');
    await modal.getByLabel('Question Text').fill(uniqueText);
    await modal.getByPlaceholder('Option A').fill('First option');
    await modal.getByPlaceholder('Option B').fill('Second option');
    await modal.getByPlaceholder('Option C').fill('Third option');
    await modal.getByPlaceholder('Option D').fill('Fourth option');
    await modal.getByLabel('Mark option B as correct').check();
    await modal.getByLabel('Explanation').fill('Option B is verified as correct.');
    await modal.getByRole('button', { name: 'Create Question' }).click();

    await expect(page.getByText(uniqueText)).toBeVisible();

    // Edit question
    const card = page.locator('article', { hasText: uniqueText });
    await card.getByRole('button', { name: 'Edit' }).click();
    const editedText = `${uniqueText} [Edited]`;
    await page.getByRole('dialog').getByLabel('Question Text').fill(editedText);
    await page.getByRole('dialog').getByRole('button', { name: 'Save Changes' }).click();

    await expect(page.getByText(editedText)).toBeVisible();

    // Delete question
    const editedCard = page.locator('article', { hasText: editedText });
    await editedCard.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete Question' }).click();

    await expect(page.getByText(editedText)).toHaveCount(0);

    expect(pageErrors).toEqual([]);
    expect(
      consoleErrors.every((msg) => /status of 401 \(Unauthorized\)/.test(msg))
    ).toBe(true);
  });

  test('landing page preview, settings profile update, exam flagging, result filters, and admin analytics/students/audit views', async ({
    page,
  }) => {
    const { pageErrors, consoleErrors } = attachErrorCollectors(page);

    // 1. Landing page interactive preview
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Examinations,\s*Simplified\./i })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Save & Next' }).click();
    await expect(page.getByText('Question 2', { exact: true })).toBeVisible();

    // 2. Register student, update profile in Settings, flag question in Exam, check Result filters
    const email = `redesign.e2e.${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Redesign Student');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('StudentPass123!');
    await page.getByLabel('Confirm password').fill('StudentPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await page.getByLabel('Full name').fill('Redesign Student Updated');
    await page.getByRole('button', { name: 'Save Profile' }).click();
    await expect(page.getByText('Profile name updated successfully.')).toBeVisible();

    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(
      page.getByRole('heading', { name: /Welcome back, Redesign Student Updated/i })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Start Examination' }).click();
    await expect(page).toHaveURL(/\/exam\/[a-f0-9]{24}$/);
    await page.getByRole('button', { name: 'Flag for review' }).click();
    await expect(
      page.getByRole('button', { name: 'Flagged', exact: true })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Submit Exam', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Submit Examination' })
      .click();
    await expect(page).toHaveURL(/\/exam\/[a-f0-9]{24}\/result$/);

    await page.getByRole('button', { name: /Unanswered \(10\)/i }).click();
    await expect(page.getByText('Detailed Question Review')).toBeVisible();

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // 3. Admin navigates Students, Analytics, and Audit Logs
    await page.getByLabel('Email address').fill('admin-e2e@examly.test');
    await page.getByLabel('Password', { exact: true }).fill('AdminE2EPassword123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole('link', { name: 'Students', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/students$/);
    await expect(page.getByText('Redesign Student Updated')).toBeVisible();

    await page.getByRole('link', { name: 'Analytics', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/analytics$/);
    await expect(
      page.getByRole('heading', { name: 'Examination Analytics' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Audit Logs', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/audit-logs$/);
    await expect(
      page.locator('table').getByText('EXAM_SUBMITTED').first()
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(
      consoleErrors.every((msg) => /status of 401 \(Unauthorized\)/.test(msg))
    ).toBe(true);
  });
});
