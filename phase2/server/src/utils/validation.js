function invalid(message) {
  const error = new Error(message)
  error.status = 400
  throw error
}
export function listingInput(body = {}, partial = false) {
  const value = {}
  for (const field of ['title', 'description', 'price', 'category', 'imageUrl']) {
    if (body[field] === undefined && partial) continue
    if (body[field] === undefined && !['title', 'price', 'category'].includes(field)) continue
    if (field === 'price') {
      if (body.price === '' || body.price === null || !['string', 'number'].includes(typeof body.price))
        invalid('Price must be a nonnegative number')
      const price = Number(body.price)
      if (!Number.isFinite(price) || price < 0 || price > 1e9)
        invalid('Price must be between 0 and 1,000,000,000 PKR')
      value.price = Math.round(price * 100) / 100
    } else {
      if (typeof body[field] !== 'string') invalid(`${field} must be text`)
      const text = body[field].trim()
      if (field === 'title' && (!text || text.length > 160)) invalid('Title must contain 1–160 characters')
      if (field === 'description' && text.length > 5000) invalid('Description is too long')
      if (
        field === 'category' &&
        !['BOOKS', 'NOTES', 'GADGETS', 'HOSTEL', 'OTHER'].includes(text.toUpperCase())
      )
        invalid('Choose a valid category')
      if (field === 'imageUrl' && text) {
        let url
        try {
          url = new URL(text)
        } catch {
          invalid('Image URL is invalid')
        }
        if (!['http:', 'https:'].includes(url.protocol)) invalid('Image URL must use HTTP or HTTPS')
      }
      value[field] = field === 'category' ? text.toUpperCase() : text
    }
  }
  return value
}
