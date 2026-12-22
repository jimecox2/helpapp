// npm run test:logs — a failed axios call never prints the login token or the password. No network.
import http from 'node:http'
import { inspect } from 'node:util'
import assert from 'node:assert/strict'
import axios from 'axios'
import { installSafeErrors } from '../lib/axiosSafeErrors.js'

const server = http.createServer((req, res) => { res.statusCode = 403; res.end('{"error":{"message":"Forbidden"}}') })
await new Promise(r => server.listen(0, '127.0.0.1', r))
const url = `http://127.0.0.1:${server.address().port}/api/x`
const send = (client, to) => client.post(to, { password: 'PASSWORD-1' }, { headers: { Authorization: 'Bearer TOKEN-1' } }).then(() => null, e => e)
const printed = e => inspect(e, { depth: 10 }) + JSON.stringify(e)

assert.match(printed(await send(axios.create(), url)), /TOKEN-1/, 'without the guard the token is printed')
const client = axios.create() // made before the guard, like the clients in lib/crud
installSafeErrors(axios)
for (const to of [url, 'http://127.0.0.1:1/x']) {
  const e = await send(client, to)
  assert.doesNotMatch(printed(e), /TOKEN-1|PASSWORD-1/)
  assert.ok(e.message && e.config.url === to, 'the message and config stay readable in code')
}
assert.equal((await send(client, url)).response.status, 403)
server.close()
console.log('ok   axios errors print no token and no password')
