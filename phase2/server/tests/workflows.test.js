import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { createApp } from '../src/app.js'

let mongo, app, seller, buyer, listing
const testDatabase = 'campusmart_test_' + randomBytes(8).toString('hex')
before(async () => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  if (!process.env.CAMPUS_TEST_MONGODB_URI)
    mongo = await MongoMemoryServer.create({
      instance: { ip: '127.0.0.1', args: ['--wiredTigerCacheSizeGB', '0.25'] },
    })
  await mongoose.connect(process.env.CAMPUS_TEST_MONGODB_URI || mongo.getUri(), { dbName: testDatabase })
  app = createApp()
})
after(async () => {
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === testDatabase)
    await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  if (mongo) await mongo.stop()
})

test('registration restricts email domain and assigns user role on the server', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Other', email: 'other@example.org', password: 'Test-pass-123!' })
    .expect(400)
  const create = async (name, email) => {
    const r = await request(app)
      .post('/api/auth/register')
      .send({ name, email, password: 'Test-pass-123!', role: 'admin' })
      .expect(201)
    assert.equal(r.body.user.role, 'user')
    assert.ok(r.body.token)
    assert.equal(r.body.user.passwordHash, undefined)
    return r.body
  }
  seller = await create('Test Seller', 'seller@lhr.nu.edu.pk')
  buyer = await create('Test Buyer', 'buyer@lhr.nu.edu.pk')
})
test('password login and protected profile work; invalid credentials are rejected', async () => {
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'seller@lhr.nu.edu.pk', password: 'wrong' })
    .expect(401)
  const r = await request(app)
    .post('/api/auth/login')
    .send({ email: 'seller@lhr.nu.edu.pk', password: 'Test-pass-123!' })
    .expect(200)
  await request(app).get('/api/auth/me').expect(401)
  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + r.body.token)
    .expect(200)
  assert.equal(me.body.id, seller.user.id)
})
test('listings persist in MongoDB, load by ID, and support search', async () => {
  await request(app).post('/api/products').send({ title: 'Book', price: 10, category: 'BOOKS' }).expect(401)
  const r = await request(app)
    .post('/api/products')
    .set('Authorization', 'Bearer ' + seller.token)
    .send({
      title: 'Calculus book',
      description: 'Owned by test seller',
      price: 1000,
      category: 'BOOKS',
      seller: buyer.user.id,
    })
    .expect(201)
  listing = r.body
  assert.equal(listing.sellerId, seller.user.id)
  const found = await request(app).get('/api/products?q=Calculus').expect(200)
  assert.equal(found.body.length, 1)
  assert.equal(found.body[0].id, listing.id)
  const saved = await mongoose.connection.collection('products').findOne({ title: 'Calculus book' })
  assert.ok(saved)
  const detail = await request(app)
    .get('/api/products/' + listing.id)
    .expect(200)
  assert.equal(detail.body.seller.name, 'Test Seller')
})
test('a buyer cannot update or remove another user listing or access admin data', async () => {
  for (const method of ['patch', 'delete'])
    await request(app)
      [method]('/api/products/' + listing.id)
      .set('Authorization', 'Bearer ' + buyer.token)
      .send({ price: 1 })
      .expect(403)
  await request(app)
    .get('/api/admin/stats')
    .set('Authorization', 'Bearer ' + buyer.token)
    .expect(403)
  const changed = await request(app)
    .patch('/api/products/' + listing.id)
    .set('Authorization', 'Bearer ' + seller.token)
    .send({ price: 900 })
    .expect(200)
  assert.equal(changed.body.price, 900)
})
test('buyer messages persist and only participants can retrieve them', async () => {
  await request(app)
    .post('/api/messages')
    .set('Authorization', 'Bearer ' + buyer.token)
    .send({ productId: listing.id, body: 'Is this book available?' })
    .expect(201)
  const inbox = await request(app)
    .get('/api/messages')
    .set('Authorization', 'Bearer ' + seller.token)
    .expect(200)
  assert.equal(inbox.body[0].body, 'Is this book available?')
  await request(app).get('/api/messages').expect(401)
  await request(app)
    .post('/api/messages')
    .set('Authorization', 'Bearer ' + seller.token)
    .send({ productId: listing.id, body: 'Self message' })
    .expect(400)
})
test('owner deletion removes the persisted listing', async () => {
  await request(app)
    .delete('/api/products/' + listing.id)
    .set('Authorization', 'Bearer ' + seller.token)
    .expect(200)
  await request(app)
    .get('/api/products/' + listing.id)
    .expect(404)
})

test('invalid listing fields and weak or malformed account credentials are rejected', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Invalid', email: 'a@@lhr.nu.edu.pk', password: 'Test-pass-123!' })
    .expect(400)
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Invalid', email: 'a@lhr.nu.edu.pk', password: 'tiny' })
    .expect(400)
  for (const body of [
    { price: 'invalid' },
    { price: -1 },
    { category: 'INVALID' },
    { title: ' ' },
    { imageUrl: 'javascript:alert(1)' },
  ]) {
    await request(app)
      .post('/api/products')
      .set('Authorization', 'Bearer ' + seller.token)
      .send({ title: 'Book', price: 100, category: 'BOOKS', ...body })
      .expect(400)
  }
})

test('image uploads use safe server extensions and reject unsupported media', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j6i8AAAAASUVORK5CYII=',
    'base64',
  )
  const saved = await request(app)
    .post('/api/products')
    .set('Authorization', 'Bearer ' + seller.token)
    .field('title', 'Upload check')
    .field('price', '100')
    .field('category', 'BOOKS')
    .attach('image', png, { filename: 'untrusted.html', contentType: 'image/png' })
    .expect(201)
  assert.match(saved.body.imageUrl, /\.png$/)
  const image = await request(app).get(new URL(saved.body.imageUrl).pathname).expect(200)
  assert.match(image.headers['content-type'], /^image\/png/)
  assert.equal(image.headers['x-content-type-options'], 'nosniff')
  await request(app)
    .patch('/api/products/' + saved.body.id)
    .set('Authorization', 'Bearer ' + buyer.token)
    .attach('image', png, { filename: 'other.png', contentType: 'image/png' })
    .expect(403)
  await request(app)
    .post('/api/products')
    .set('Authorization', 'Bearer ' + seller.token)
    .field('title', 'Invalid upload')
    .field('price', '1')
    .field('category', 'BOOKS')
    .attach('image', Buffer.from('<script>test</script>'), { filename: 'bad.html', contentType: 'text/html' })
    .expect(400)
  await request(app)
    .delete('/api/products/' + saved.body.id)
    .set('Authorization', 'Bearer ' + seller.token)
    .expect(200)
})
