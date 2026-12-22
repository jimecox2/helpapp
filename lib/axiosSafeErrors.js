// lib/axiosSafeErrors.js — an axios error carries the whole request: the login token in its headers, and the password in
// its body at sign-in. console.error(error) would print them to the server log. This hides those parts from printing;
// code can still read error.config and error.response. Same file in tbwww and helpapp (Jim, 22 Dec 2026).

const hide = (obj, key) => {
  if (obj && typeof obj === 'object' && key in obj) {
    Object.defineProperty(obj, key, { value: obj[key], enumerable: false, configurable: true, writable: true })
  }
}

export function hideRequest(error) {
  if (!error || typeof error !== 'object') return error
  hide(error, 'config')
  hide(error, 'request')
  hide(error.response, 'config')
  hide(error.response, 'request')
  const toJSON = () => ({ name: error.name, message: error.message, code: error.code, status: error.response?.status })
  Object.defineProperty(error, 'toJSON', { value: toJSON, enumerable: false, configurable: true })
  return error
}

// Installed once by config/site.js. Every axios.create() client shares Axios.prototype.request, so all of them are covered.
export function installSafeErrors(axios) {
  const proto = axios?.Axios?.prototype
  if (!proto || proto.__tbSafeErrors) return
  const request = proto.request
  proto.__tbSafeErrors = true
  proto.request = async function (...args) {
    try {
      return await request.apply(this, args)
    } catch (error) {
      throw hideRequest(error)
    }
  }
}
