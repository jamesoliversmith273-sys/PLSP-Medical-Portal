const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export const getToken   = () => localStorage.getItem('plsp_token')
export const setToken   = (t) => localStorage.setItem('plsp_token', t)
export const clearToken = () => localStorage.removeItem('plsp_token')

async function req(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  const tok = getToken()
  if (tok) headers['Authorization'] = `Bearer ${tok}`

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

const get   = (p)    => req('GET',    p)
const post  = (p, b) => req('POST',   p, b)
const patch = (p, b) => req('PATCH',  p, b)
const del   = (p)    => req('DELETE', p)

// Auth
export const login    = async (email, password) => { const d = await post('/auth/login', { email, password }); setToken(d.token); return d.user }
export const register = (no, email, pw) => post('/auth/register', { studentNo: no, email, password: pw })
export const logout   = async () => { try { await post('/auth/logout') } finally { clearToken() } }
export const getMe    = () => get('/auth/me')

// Students
export const getAllStudents   = () => get('/students')
export const getMyRecord      = () => get('/students/me')
export const getStudent       = (id) => get(`/students/${id}`)
export const submitForm       = (form) => post('/students/form', form)
export const updateMedical    = (id, d) => patch(`/students/${id}/medical`, d)
export const updateInfo       = (id, d) => patch(`/students/${id}/info`, d)
export const archiveStudent   = (id) => patch(`/students/${id}/archive`)
export const unarchiveStudent = (id) => patch(`/students/${id}/unarchive`)
export const deleteStudent    = (id) => del(`/students/${id}`)

// Doctors
export const getDoctors  = () => get('/doctors')
export const addDoctor   = (d) => post('/doctors', d)
export const deleteDoctor = (id) => del(`/doctors/${id}`)

// Stats / Logs
export const getStats = () => get('/stats')
export const getLogs  = () => get('/logs')
