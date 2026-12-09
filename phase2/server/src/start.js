import 'dotenv/config'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connectDb } from './config/db.js'

if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 32 ||
  process.env.JWT_SECRET.startsWith('replace-with')
) {
  console.error(
    'Set MONGODB_URI and a JWT_SECRET of at least 32 characters. See README or npm run dev:local.',
  )
  process.exit(1)
}
await connectDb(process.env.MONGODB_URI)
const server = createApp().listen(Number(process.env.PORT) || 5000, process.env.HOST || '127.0.0.1')
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () =>
    server.close(async () => {
      await mongoose.disconnect()
      process.exit(0)
    }),
  )
