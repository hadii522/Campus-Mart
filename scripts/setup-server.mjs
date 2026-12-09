import { spawnSync } from 'node:child_process'
const npmCli = process.env.npm_execpath
if (!npmCli) throw new Error('Run this script through npm run setup:server.')
const result = spawnSync(process.execPath, [npmCli, 'ci', '--prefix', 'phase2/server'], {
  stdio: 'inherit',
  env: { ...process.env, MONGOMS_DISABLE_POSTINSTALL: '1' },
  windowsHide: true,
})
if (result.error) throw result.error
process.exitCode = result.status || 0
