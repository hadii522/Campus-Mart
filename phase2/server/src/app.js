import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/authRoutes.js'
import productRoutes from './routes/productRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import messageRoutes from './routes/messageRoutes.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    next()
  })
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
  app.use(express.json({ limit: '64kb' }))
  const directory = path.dirname(fileURLToPath(import.meta.url))
  app.use('/uploads', express.static(path.join(directory, '../uploads'), { dotfiles: 'deny' }))
  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'CampusMart API' }))
  app.use('/api/auth', authRoutes)
  app.use('/api/products', productRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api/messages', messageRoutes)
  app.use((error, _req, res, _next) => {
    const inputError = error.name === 'ValidationError' || error.name === 'CastError'
    const status = error.status || (error.code === 'LIMIT_FILE_SIZE' ? 413 : inputError ? 400 : 500)
    res.status(status).json({ error: status < 500 ? error.message : 'Server error' })
  })
  return app
}
