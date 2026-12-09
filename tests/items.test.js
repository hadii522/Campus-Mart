import test from 'node:test'
import assert from 'node:assert/strict'
import { configureStore } from '@reduxjs/toolkit'
import reducer, { addItem, fetchProducts, updateItem, deleteItem } from '../src/store/itemsSlice.js'

Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null }, configurable: true })
const store = () => configureStore({ reducer: { item: reducer } })
test('fresh application state contains no fabricated listings', () => {
  assert.deepEqual(store().getState().item.itemIds, [])
})
test('listing creation uses the API result and never trusts a supplied owner ID', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'http://localhost:5000/api/products')
      assert.equal(JSON.parse(options.body).sellerId, undefined)
      return {
        ok: true,
        json: async () => ({ id: 'server-id', sellerId: 'authenticated-user', title: 'Saved book' }),
      }
    }
    const s = store()
    await s.dispatch(addItem({ sellerId: 'forged', title: 'Book', price: 0, category: 'BOOKS' })).unwrap()
    assert.equal(s.getState().item.itemsByID['server-id'].sellerId, 'authenticated-user')
  } finally {
    globalThis.fetch = original
  }
})
test('failed mutation keeps existing data and exposes the backend error', async () => {
  const original = globalThis.fetch
  try {
    const s = store()
    s.dispatch(fetchProducts.fulfilled([{ id: '1', title: 'Original' }], 'request'))
    globalThis.fetch = async () => ({
      ok: false,
      statusText: 'Forbidden',
      json: async () => ({ error: 'Not your listing' }),
    })
    await assert.rejects(
      s.dispatch(updateItem({ id: '1', title: 'Changed' })).unwrap(),
      (e) => e === 'Not your listing',
    )
    assert.equal(s.getState().item.itemsByID['1'].title, 'Original')
    assert.equal(s.getState().item.error, 'Not your listing')
  } finally {
    globalThis.fetch = original
  }
})
test('deletion waits for backend confirmation before removing local state', async () => {
  const original = globalThis.fetch
  try {
    const s = store()
    s.dispatch(fetchProducts.fulfilled([{ id: '1', title: 'Saved' }], 'request'))
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ ok: true }) })
    await s.dispatch(deleteItem('1')).unwrap()
    assert.deepEqual(s.getState().item.itemIds, [])
  } finally {
    globalThis.fetch = original
  }
})
