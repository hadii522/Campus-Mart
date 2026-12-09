import { test, expect } from '@playwright/test'
import fs from 'node:fs'

test('accounts, persisted listing edits, buyer messages and owner deletion', async ({ page, browser }) => {
  const stamp = Date.now(),
    title = 'Data Structures textbook',
    message = `Availability question ${stamp}`
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  async function register(target, name, email) {
    await target.goto('/register')
    await target.locator('#name').fill(name)
    await target.locator('#reg-email').fill(email)
    await target.locator('#phone').fill('0000000000')
    await target.locator('#department').fill('Data Science')
    await target.locator('#reg-password').fill('Browser-test-123!')
    await target.locator('form button[type=submit]').click()
    await expect(target).toHaveURL(/dashboard/)
  }
  await register(page, 'Verification Seller', `seller${stamp}@lhr.nu.edu.pk`)
  await page.goto('/my-products')
  await page.locator('#ptitle').fill(title)
  await page.locator('#pdesc').fill('Clean copy, available for campus collection.')
  await page.locator('#pprice').fill('1200')
  await page.getByRole('button', { name: 'Publish listing' }).click()
  await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.locator('#pprice').fill('1100')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.locator('#ptitle')).toHaveValue('')
  const detail = await page.getByRole('link', { name: title, exact: true }).getAttribute('href')
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5173' })
  const buyer = await context.newPage()
  await register(buyer, 'Verification Buyer', `buyer${stamp}@lhr.nu.edu.pk`)
  await buyer.goto(detail)
  await expect(buyer.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await buyer.locator('#seller-message').fill(message)
  await buyer.getByRole('button', { name: 'Send message' }).click()
  await expect(buyer.getByText('Message sent.', { exact: true })).toBeVisible()
  fs.mkdirSync('docs/screenshots', { recursive: true })
  await buyer.screenshot({ path: 'docs/screenshots/listing.png', fullPage: true })
  await context.close()
  await page.goto('/messages')
  await expect(page.getByText(message, { exact: true })).toBeVisible()
  await page.goto('/my-products')
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('link', { name: title, exact: true })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('mobile screens fit the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const url of ['/', '/products', '/register']) {
    await page.goto(url)
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 8)
        .map((e) => ({ tag: e.tagName, classes: e.className, right: e.getBoundingClientRect().right })),
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      JSON.stringify({ url, overflow }),
    ).toBe(true)
  }
  fs.mkdirSync('docs/screenshots', { recursive: true })
  await page.screenshot({ path: 'docs/screenshots/mobile.png', fullPage: true })
})
