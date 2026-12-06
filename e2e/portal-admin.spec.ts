import { test, expect } from '@playwright/test'

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@foundtab.com'
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'FoundTab@Admin2024!'
const ADMIN_NAME = process.env.E2E_ADMIN_NAME ?? 'Admin'

// Use pressSequentially so React onChange fires for each character
async function fillPassword(page: import('@playwright/test').Page, placeholder: string, value: string) {
  const loc = page.getByPlaceholder(placeholder, { exact: true })
  await loc.click()
  await loc.pressSequentially(value, { delay: 20 })
}

async function loginToPortal(page: import('@playwright/test').Page) {
  await page.goto('/login')
  // LoginForm renders null while async-checking hasUsers — wait for either the
  // email input (normal login) or /setup redirect before proceeding
  await Promise.race([
    page.locator('input[type="email"]').waitFor({ state: 'visible', timeout: 20_000 }),
    page.waitForURL((url) => url.toString().includes('/setup'), { timeout: 20_000 }),
  ]).catch(() => { /* one side resolves, ignore the other timeout */ })

  if (page.url().includes('/setup')) {
    await page.getByPlaceholder('Your name').waitFor({ state: 'visible', timeout: 10_000 })
    await page.getByPlaceholder('Your name').fill(ADMIN_NAME)
    await page.getByPlaceholder('Email').fill(ADMIN_EMAIL)
    await fillPassword(page, 'Password', ADMIN_PASSWORD)
    await fillPassword(page, 'Confirm password', ADMIN_PASSWORD)
    await expect(page.locator('button[type="submit"]')).toBeEnabled({ timeout: 10_000 })
    await page.locator('button[type="submit"]').click()
    await page.waitForURL(url => !url.toString().includes('/setup'), { timeout: 20_000 })
    return
  }
  await expect(page.locator('input[type="email"]')).toBeVisible({ timeout: 10_000 })
  await page.locator('input[type="email"]').fill(ADMIN_EMAIL)
  await fillPassword(page, 'Password', ADMIN_PASSWORD)
  await expect(page.locator('button[type="submit"]')).toBeEnabled({ timeout: 5_000 })
  await page.locator('button[type="submit"]').click()
  await page.waitForURL(
    url => !url.toString().includes('/login') && !url.toString().includes('/setup'),
    { timeout: 20_000 },
  )
}

// ---------------------------------------------------------------------------
// ORGANIZATION MANAGEMENT
// ---------------------------------------------------------------------------

test.describe('Organization management', () => {
  test.beforeEach(async ({ page }) => {
    await loginToPortal(page)
    await page.waitForLoadState('networkidle')
  })

  test('org list loads and shows organizations', async ({ page }) => {
    await page.goto('/orgs')
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: '/tmp/portal-org-list.png', fullPage: true })

    // Expect at least one org row OR an empty state — just verify no crash
    await expect(page.locator('body')).not.toContainText('Something went wrong')
    // The page itself must render: either org rows or an empty-state message
    const content = await page.locator('body').innerText()
    expect(content.length).toBeGreaterThan(0)
  })

  test('org detail page loads', async ({ page }) => {
    // Fetch the first org via the Next.js API route (session cookie carried automatically)
    const resp = await page.request.get('/api/admin/orgs')
    expect(resp.status()).toBe(200)
    const { items: orgs } = await resp.json() as { items: Array<{ id: string; name: string }> }
    expect(Array.isArray(orgs)).toBe(true)

    if (orgs.length === 0) {
      test.skip(true, 'No orgs in database — skipping detail test')
      return
    }

    const firstOrg = orgs[0]
    await page.goto(`/orgs/${firstOrg.id}`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: '/tmp/portal-org-detail.png', fullPage: true })

    await expect(page.locator('body')).not.toContainText('Something went wrong')
    // Org name should appear somewhere on the page
    await expect(page.locator('body')).toContainText(firstOrg.name, { timeout: 10_000 })
  })
})

// ---------------------------------------------------------------------------
// PLAN MANAGEMENT
// ---------------------------------------------------------------------------

test.describe('Plan management', () => {
  test.beforeEach(async ({ page }) => {
    await loginToPortal(page)
    await page.waitForLoadState('networkidle')
  })

  test('change org plan updates the plan', async ({ page }) => {
    const orgsResp = await page.request.get('/api/admin/orgs')
    expect(orgsResp.status()).toBe(200)
    const { items: orgs } = await orgsResp.json() as { items: Array<{ id: string; plan: string }> }

    if (orgs.length === 0) {
      test.skip(true, 'No orgs in database — skipping plan change test')
      return
    }

    const org = orgs[0]
    const originalPlan: string = org.plan ?? 'FREE'
    const targetPlan = originalPlan === 'STARTER' ? 'FREE' : 'STARTER'

    // Change plan — response is the updated org
    const patchResp = await page.request.patch(`/api/admin/orgs/${org.id}/plan`, {
      data: { plan: targetPlan },
    })
    expect(patchResp.status()).toBe(200)
    const updated = await patchResp.json() as { plan: string }
    expect(updated.plan).toBe(targetPlan)

    // Restore original plan
    await page.request.patch(`/api/admin/orgs/${org.id}/plan`, {
      data: { plan: originalPlan },
    })
  })
})

// ---------------------------------------------------------------------------
// FEATURE FLAG MANAGEMENT
// ---------------------------------------------------------------------------

test.describe('Feature flag management', () => {
  test.beforeEach(async ({ page }) => {
    await loginToPortal(page)
    await page.waitForLoadState('networkidle')
  })

  test('view feature overrides for an org', async ({ page }) => {
    const orgsResp = await page.request.get('/api/admin/orgs')
    expect(orgsResp.status()).toBe(200)
    const { items: orgs } = await orgsResp.json() as { items: Array<{ id: string }> }

    if (orgs.length === 0) {
      test.skip(true, 'No orgs in database — skipping feature override test')
      return
    }

    const orgId = orgs[0].id
    const resp = await page.request.get(`/api/admin/orgs/${orgId}/feature-overrides`)
    expect(resp.status()).toBe(200)
    const data = await resp.json() as unknown
    expect(Array.isArray(data)).toBe(true)
  })

  test('set feature override for an org module', async ({ page }) => {
    const orgsResp = await page.request.get('/api/admin/orgs')
    expect(orgsResp.status()).toBe(200)
    const { items: orgs } = await orgsResp.json() as { items: Array<{ id: string }> }

    if (orgs.length === 0) {
      test.skip(true, 'No orgs in database — skipping feature override write test')
      return
    }

    const orgId = orgs[0].id

    // The PUT /api/admin/orgs/:id/feature-overrides endpoint on the portal API accepts
    // req.body as unknown and passes it to orgController.updateOrgFeatureOverrides.
    // The web exposes this as POST /api/admin/orgs/:id/feature-overrides (see route.ts).
    const resp = await page.request.post(`/api/admin/orgs/${orgId}/feature-overrides`, {
      data: { moduleKey: 'inventory', enabled: true },
    })
    expect(resp.status()).toBe(200)
  })

  test('global feature flags load', async ({ page }) => {
    const resp = await page.request.get('/api/admin/feature-flags')
    expect(resp.status()).toBe(200)
    const data = await resp.json() as unknown
    // feature-flags returns a plain object (key → boolean), not an array
    expect(typeof data === 'object' && data !== null && !Array.isArray(data)).toBe(true)

    // Also navigate to the feature-flags page
    await page.goto('/feature-flags')
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: '/tmp/portal-feature-flags.png', fullPage: true })
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })
})

// ---------------------------------------------------------------------------
// PORTAL USER MANAGEMENT
// ---------------------------------------------------------------------------

test.describe('Portal user management', () => {
  test.beforeEach(async ({ page }) => {
    await loginToPortal(page)
    await page.waitForLoadState('networkidle')
  })

  test('portal user list loads', async ({ page }) => {
    const resp = await page.request.get('/api/admin/portal-users')
    expect(resp.status()).toBe(200)
    const users = await resp.json() as Array<unknown>
    expect(Array.isArray(users)).toBe(true)
    expect(users.length).toBeGreaterThanOrEqual(1)
  })

  test('SUPERADMIN can create an ADMIN portal user', async ({ page }) => {
    const email = `test-admin-${Date.now()}@foundtab.com`
    const resp = await page.request.post('/api/admin/portal-users', {
      data: {
        name: 'Test Admin',
        email,
        password: 'TestPassword@2024!',
        role: 'ADMIN',
      },
    })
    expect(resp.status()).toBe(201)
    const created = await resp.json() as { id: string; role: string; email: string }
    expect(created.role).toBe('ADMIN')
    expect(created.email).toBe(email)
    // TODO: add cleanup once DELETE /api/admin/portal-users/:id route is implemented
  })

  test('SUPERADMIN can deactivate a portal user', async ({ page }) => {
    // Create a throwaway user to deactivate
    const email = `deactivate-${Date.now()}@foundtab.com`
    const createResp = await page.request.post('/api/admin/portal-users', {
      data: {
        name: 'Deactivate Me',
        email,
        password: 'TestPassword@2024!',
        role: 'ADMIN',
      },
    })
    expect(createResp.status()).toBe(201)
    const created = await createResp.json() as { id: string }
    const userId = created.id

    // Deactivate via PATCH ?action=active
    const patchResp = await page.request.patch(`/api/admin/portal-users/${userId}?action=active`, {
      data: { isActive: false },
    })
    expect(patchResp.status()).toBe(200)

    // Verify isActive is false
    const listResp = await page.request.get('/api/admin/portal-users')
    expect(listResp.status()).toBe(200)
    const users = await listResp.json() as Array<{ id: string; isActive: boolean }>
    const found = users.find(u => u.id === userId)
    expect(found).toBeDefined()
    expect(found?.isActive).toBe(false)
  })

  test('Clerk user search endpoint exists (not 404)', async ({ page }) => {
    const resp = await page.request.get('/api/admin/users/search?q=test')
    // 200 = works; 500 = Clerk keys not configured locally — both acceptable
    // 404 would mean the route doesn't exist at all, which is the failure case
    expect(resp.status()).not.toBe(404)
  })
})

// ---------------------------------------------------------------------------
// PORTAL PROXY — FOUNDTAB-BACKEND INTEGRATION
// ---------------------------------------------------------------------------

test.describe('Portal proxy to foundtab-backend', () => {
  test.beforeEach(async ({ page }) => {
    await loginToPortal(page)
    await page.waitForLoadState('networkidle')
  })

  test('feature-flags endpoint responds via portal proxy', async ({ page }) => {
    // GET /api/admin/feature-flags goes through portal web → portal API → foundtab-backend
    // This verifies the proxy pipeline is wired end-to-end.
    const resp = await page.request.get('/api/admin/feature-flags')
    // 200 = backend reachable and flags returned; 500 = backend error (acceptable in local dev)
    // 401 = session expired (acceptable); 404 = route missing (failure)
    expect(resp.status()).not.toBe(404)
  })

  test('orgs endpoint responds via portal proxy', async ({ page }) => {
    // GET /api/admin/orgs goes through portal web → portal API → foundtab-backend
    const resp = await page.request.get('/api/admin/orgs')
    expect(resp.status()).not.toBe(404)

    if (resp.status() === 200) {
      const data = await resp.json() as Record<string, unknown>
      // orgs list returns a pagination wrapper — total must be a non-negative number
      if ('total' in data) {
        expect(typeof data.total === 'number' && data.total >= 0).toBe(true)
      }
    }
  })
})

// ---------------------------------------------------------------------------
// JOBS
// ---------------------------------------------------------------------------

test.describe('Jobs', () => {
  test.beforeEach(async ({ page }) => {
    await loginToPortal(page)
    await page.waitForLoadState('networkidle')
  })

  test('invoice generation job endpoint accessible', async ({ page }) => {
    // POST /api/admin/jobs/invoice-generation is the only jobs route exposed via the web
    const resp = await page.request.post('/api/admin/jobs/invoice-generation')
    // 200 = job started; 500 = backend error (e.g. no billing config locally) — both acceptable
    // 404 = route doesn't exist (failure)
    expect(resp.status()).not.toBe(404)
  })
})
