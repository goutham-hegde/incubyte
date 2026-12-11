import { ApiError, messageFromDetail } from './errors'
import { mockRequest } from './mock'
import { getToken } from './session'

const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// The auth layer registers a callback so an expired token logs the user out everywhere.
let onUnauthorized = () => {}
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

export const isMockMode = USE_MOCK

/**
 * Single entry point for every HTTP call.
 * @param {string} method  GET | POST | PUT | DELETE
 * @param {string} path    e.g. "/api/events"
 * @param {{ body?: object, auth?: boolean }} options  `auth: false` skips the bearer token.
 */
export async function request(method, path, { body, auth = true } = {}) {
  const token = auth ? getToken() : null

  try {
    if (USE_MOCK) return await mockRequest(method, path, { body, token })
    return await send(method, path, { body, token })
  } catch (error) {
    // A 401 on a protected call means the token is missing/expired: sign the user out.
    if (error instanceof ApiError && error.status === 401 && auth) onUnauthorized()
    throw error
  }
}

async function send(method, path, { body, token }) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Please check that the backend is running.', 0)
  }

  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(messageFromDetail(payload?.detail), response.status)
  return payload
}
