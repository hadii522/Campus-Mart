import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = path.resolve(process.env.CAMPUS_DATA_DIR || path.join(root, 'data'))
fs.mkdirSync(path.join(data, 'mongo'), { recursive: true })
process.env.MONGOMS_DOWNLOAD_DIR ||= path.join(data, 'binaries')
if (!process.env.MONGOMS_SYSTEM_BINARY && process.platform === 'win32') {
  const installed = path.join(process.env.ProgramFiles || 'C:/Program Files', 'MongoDB', 'Server')
  if (fs.existsSync(installed)) {
    const binary = fs
      .readdirSync(installed)
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
      .map((version) => path.join(installed, version, 'bin', 'mongod.exe'))
      .find((candidate) => fs.existsSync(candidate))
    if (binary) process.env.MONGOMS_SYSTEM_BINARY = binary
  }
}
const require = createRequire(path.join(root, 'phase2/server/package.json'))
const { MongoMemoryServer } = require('mongodb-memory-server')
const mongoose = require('mongoose')
const secret = path.join(data, 'jwt-secret.txt')
if (!fs.existsSync(secret))
  fs.writeFileSync(secret, randomBytes(48).toString('base64url'), { flag: 'wx', mode: 0o600 })
process.env.JWT_SECRET = fs.readFileSync(secret, 'utf8')
process.env.CLIENT_ORIGIN = 'http://127.0.0.1:5173'
process.env.PUBLIC_URL = 'http://127.0.0.1:5000'
const mongo = process.env.CAMPUS_MONGODB_URI
  ? null
  : await MongoMemoryServer.create({
      instance: {
        dbPath: path.join(data, 'mongo'),
        dbName: 'campusmart',
        ip: '127.0.0.1',
        port: 27018,
        storageEngine: 'wiredTiger',
      },
    })
await mongoose.connect(process.env.CAMPUS_MONGODB_URI || mongo.getUri('campusmart'))
const { createApp } = await import('../phase2/server/src/app.js')
const server = createApp().listen(5000, '127.0.0.1')
const frontend = spawn(
  process.execPath,
  [path.join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5173', '--strictPort'],
  {
    cwd: root,
    env: { ...process.env, VITE_API_URL: 'http://127.0.0.1:5000/api' },
    stdio: 'inherit',
    windowsHide: true,
  },
)
let stopping = false
async function stop(code = 0) {
  if (stopping) return
  stopping = true
  frontend.kill()
  await new Promise((resolve) => server.close(resolve))
  await mongoose.disconnect()
  if (mongo) await mongo.stop({ doCleanup: false, force: false })
  process.exit(code)
}
frontend.on('exit', (code) => {
  if (!stopping) void stop(code || 1)
})
frontend.on('error', (error) => {
  console.error(error.message)
  void stop(1)
})
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => void stop())
server.on('error', (error) => {
  console.error(error.message)
  void stop(1)
})
console.log('CampusMart: http://127.0.0.1:5173 · persistent local MongoDB · Ctrl+C stops services')
