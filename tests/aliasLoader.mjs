// Lets node run app modules that import '@/...' (jsconfig.json paths) in tests:
//   node --import ./tests/aliasLoader.mjs tests/<file>.mjs
import { register } from 'node:module'
import { pathToFileURL } from 'node:url'

const root = pathToFileURL(`${process.cwd()}/`).href
register(`data:text/javascript,${encodeURIComponent(`
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = ${JSON.stringify(root)}
const map = [['@/auth/', 'app/auth/'], ['@/crud/', 'lib/crud/'], ['@/', '']]
export async function resolve(spec, ctx, next) {
  for (const [from, to] of map) {
    if (spec.startsWith(from)) {
      let url = root + to + spec.slice(from.length)
      if (!/\\.[mc]?jsx?$/.test(url)) for (const ext of ['.js', '.jsx', '/index.js']) {
        if (existsSync(fileURLToPath(url + ext))) { url += ext; break }
      }
      return next(url, ctx)
    }
  }
  return next(spec, ctx)
}`)}`)
