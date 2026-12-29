import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const hash = createHash('sha256')
const worker = readFileSync('scripts/service-worker.js', 'utf8')
hash.update(worker)
const assets = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => entry.parentPath + '/' + entry.name)
  .sort()
  .map((path) => {
    hash.update(path).update(readFileSync(path))
    return path.slice('dist'.length)
  })
const version = hash.digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  worker.replace('BUILD_ID', version).replace('ASSET_LIST', JSON.stringify(assets)),
)
