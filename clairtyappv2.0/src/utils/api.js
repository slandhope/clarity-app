import AsyncStorage from '@react-native-async-storage/async-storage'
import { API_URL } from '../constants'

function withTimeout(ms, label) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = setTimeout(() => {
    try { ctrl?.abort() } catch (_) {}
    console.warn('[CLAIRTYAPP_V2] timeout', label, ms + 'ms')
  }, ms)
  return { signal: ctrl?.signal, clear: () => clearTimeout(timer) }
}

export async function apiCall(endpoint, options = {}) {
  const token = await AsyncStorage.getItem('auth-token')
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  console.log('apiCall token:', token ? 'YES' : 'NO', endpoint)
  if(token) {
    headers['Authorization'] = 'Bearer ' + token
  }

  // Claude /api/chat often exceeds 8s; keep other routes snappy
  const timeoutMs = String(endpoint).includes('/api/chat') ? 60000 : 8000
  const t = withTimeout(timeoutMs, endpoint)
  try {
    const res = await fetch(API_URL + endpoint, {
      ...options,
      headers,
      signal: options.signal || t.signal,
    })

    if(res.status === 401 || res.status === 403) {
      console.log('Auth failed, clearing token')
      await AsyncStorage.removeItem('auth-token')
    }

    return res
  } finally {
    t.clear()
  }
}

export async function login(userId, name, loginType) {
  const t = withTimeout(8000, '/api/login')
  try {
    const res = await fetch(API_URL + '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, name, loginType }),
      signal: t.signal,
    })
    const json = await res.json()
    if(json.token) {
      await AsyncStorage.setItem('auth-token', json.token)
      console.log('JWT token saved')
      return true
    }
    return false
  } catch(e) {
    console.log('Login failed:', e.message)
    return false
  } finally {
    t.clear()
  }
}
