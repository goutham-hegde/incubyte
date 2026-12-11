// Persists the logged-in session (JWT + user) in localStorage so a refresh keeps you signed in.
const TOKEN_KEY = 'ticketnest.token'
const USER_KEY = 'ticketnest.user'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function readSession() {
  const token = localStorage.getItem(TOKEN_KEY)
  const rawUser = localStorage.getItem(USER_KEY)
  if (!token || !rawUser) return null
  try {
    return { token, user: JSON.parse(rawUser) }
  } catch {
    clearSession()
    return null
  }
}

export function saveSession({ access_token, user }) {
  localStorage.setItem(TOKEN_KEY, access_token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
