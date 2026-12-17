import { PUBLIC_DEMO_MODE } from '../config/demo'

function assertLocalMode() {
  if (PUBLIC_DEMO_MODE) {
    throw new Error(
      'This operation is unavailable in public demo mode.'
    )
  }
}

import axios from 'axios'

// ==========================================
// AXIOS CONFIGURATION
// ==========================================

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'http://127.0.0.1:8000',

  timeout: 10000,
})

// ==========================================
// HEALTH API
// ==========================================

export async function getHealth() {
  const response = await api.get('/health')
  return response.data
}

// ==========================================
// SYSTEM MONITORING APIs
// ==========================================

export async function getMetrics() {
  const response = await api.get('/metrics')
  return response.data
}

export async function collectMetrics() {
  assertLocalMode()

  const response = await api.post('/metrics/collect')
  return response.data
}

export async function getMetricsHistory(limit = 100) {
  const response = await api.get('/metrics/history', {
    params: { limit },
  })

  return response.data
}

// ==========================================
// APPLICATION HEALTH API
// ==========================================

export async function getApplicationHealth() {
  const response = await api.get('/applications/health')
  return response.data
}

// ==========================================
// SYSTEM LOGS API
// ==========================================

export async function getLogs(limit = 50) {
  const response = await api.get('/logs', {
    params: { limit },
  })

  return response.data
}

// ==========================================
// INCIDENT MANAGEMENT APIs
// ==========================================

export async function getIncidents() {
  const response = await api.get('/incidents')
  return response.data
}

export async function getIncidentSummary() {
  const response = await api.get('/incidents/summary')
  return response.data
}

export async function getIncidentDetails(incidentId) {
  const response = await api.get(
    `/incidents/${encodeURIComponent(incidentId)}`
  )

  return response.data
}

export async function detectIncidents() {
  assertLocalMode()

  const response = await api.post(
    '/incidents/detect',
    null,
    { timeout: 20000 }
  )

  return response.data
}

// ==========================================
// AI ANALYSIS APIs
// ==========================================

export async function generateIncidentAnalysis(incidentId) {
  assertLocalMode()

  const response = await api.post(
    `/incidents/${encodeURIComponent(incidentId)}/analyze`,
    null,
    { timeout: 120000 }
  )

  return response.data
}

export async function getIncidentAnalyses(
  incidentId,
  limit = 20
) {
  const response = await api.get(
    `/incidents/${encodeURIComponent(incidentId)}/analyses`,
    { params: { limit } }
  )

  return response.data
}

export async function getLatestIncidentAnalysis(incidentId) {
  const response = await api.get(
    `/incidents/${encodeURIComponent(incidentId)}/analyses/latest`
  )

  return response.data
}

export async function getAllAnalyses(limit = 20) {
  const response = await api.get('/analyses', {
    params: { limit },
  })

  return response.data
}

export async function getAnalysisStatistics() {
  const response = await api.get('/analyses/stats')
  return response.data
}

export async function getAnalysisDetails(analysisId) {
  const response = await api.get(
    `/analyses/${encodeURIComponent(analysisId)}`
  )

  return response.data
}

// ==========================================
// DATABASE API
// ==========================================

export async function getDatabaseStatistics() {
  const response = await api.get('/database/stats')
  return response.data
}


// ==========================================
// SETTINGS API
// ==========================================

export async function getSettings() {
  const response = await api.get('/settings')
  return response.data
}

export default api
