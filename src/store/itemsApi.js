import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'
import { api } from '../api/client.js'

export const CATEGORIES = [
  { value: 'BOOKS', label: 'Books' },
  { value: 'NOTES', label: 'Notes & materials' },
  { value: 'GADGETS', label: 'Gadgets' },
  { value: 'HOSTEL', label: 'Hostel & accessories' },
  { value: 'OTHER', label: 'Other' },
]
const request = (type, action) =>
  createAsyncThunk(type, async (payload, { rejectWithValue }) => {
    try {
      return await action(payload)
    } catch (error) {
      return rejectWithValue(error.message)
    }
  })
export const fetchProducts = request('items/fetch', () => api('/products'))
export const fetchProduct = request('items/detail', (id) => api(`/products/${encodeURIComponent(id)}`))
export const addItem = request('items/add', ({ sellerId: _ignored, ...body }) =>
  api('/products', { method: 'POST', body }),
)
export const updateItem = request('items/update', ({ id, ...body }) =>
  api(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
)
export const deleteItem = request('items/delete', async (id) => {
  await api(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
  return id
})
const put = (state, item) => {
  if (!state.itemsByID[item.id]) state.itemIds.unshift(item.id)
  state.itemsByID[item.id] = item
}
const slice = createSlice({
  name: 'items',
  initialState: { itemsByID: {}, itemIds: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (builder) => {
    for (const thunk of [fetchProducts, fetchProduct, addItem, updateItem, deleteItem]) {
      builder.addCase(thunk.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      builder.addCase(thunk.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || action.error.message
      })
    }
    builder.addCase(fetchProducts.fulfilled, (state, action) => {
      state.itemsByID = {}
      state.itemIds = []
      for (const item of action.payload) put(state, item)
      state.itemIds.reverse()
      state.status = 'idle'
    })
    for (const thunk of [fetchProduct, addItem, updateItem]) {
      builder.addCase(thunk.fulfilled, (state, action) => {
        put(state, action.payload)
        state.status = 'idle'
      })
    }
    builder.addCase(deleteItem.fulfilled, (state, action) => {
      delete state.itemsByID[action.payload]
      state.itemIds = state.itemIds.filter((id) => id !== action.payload)
      state.status = 'idle'
    })
  },
})
export const selectAllItems = createSelector([(s) => s.item.itemIds, (s) => s.item.itemsByID], (ids, items) =>
  ids.map((id) => items[id]),
)
export const selectItemsForSeller = createSelector([selectAllItems, (_s, id) => id], (items, id) =>
  id ? items.filter((item) => item.sellerId === id) : [],
)
export default slice.reducer
