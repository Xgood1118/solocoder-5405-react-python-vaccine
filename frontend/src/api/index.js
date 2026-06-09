const BASE_URL = '/api'

async function request(url, options = {}) {
  try {
    const headers = {}
    if (options.body) {
      headers['Content-Type'] = 'application/json'
    }
    if (options.headers) {
      Object.assign(headers, options.headers)
    }

    const response = await fetch(`${BASE_URL}${url}`, {
      ...options,
      headers,
    })

    const contentType = response.headers.get('content-type')
    let data
    if (contentType && contentType.includes('application/json')) {
      data = await response.json()
    } else {
      const text = await response.text()
      try {
        data = JSON.parse(text)
      } catch {
        data = { detail: text || `HTTP ${response.status}` }
      }
    }

    if (!response.ok) {
      const errorMessage = data?.detail || data?.message || `请求失败 (HTTP ${response.status})`
      throw new Error(errorMessage)
    }

    return data
  } catch (error) {
    console.error(`API Error [${options.method || 'GET'} ${url}]:`, error.message)
    throw error
  }
}

export const childApi = {
  list: (keyword = '', allergy = '') =>
    request(`/children?keyword=${encodeURIComponent(keyword)}&allergy=${encodeURIComponent(allergy)}`),
  get: (id) => request(`/children/${id}`),
  create: (data) => request('/children', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/children/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => request(`/children/${id}`, { method: 'DELETE' }),
}

export const vaccineApi = {
  list: (category = '') => request(`/vaccines?category=${category}`),
  get: (id) => request(`/vaccines/${id}`),
}

export const scheduleApi = {
  generate: (childId) =>
    request('/schedules/generate', { method: 'POST', body: JSON.stringify({ child_id: childId }) }),
  getByChild: (childId) => request(`/schedules/child/${childId}`),
  upcoming: (daysAhead = 7) => request(`/schedules/upcoming?days_ahead=${daysAhead}`),
  sendReminders: () => request('/schedules/send-reminders', { method: 'POST' }),
}

export const recordApi = {
  list: (childId = '') => request(`/records?child_id=${childId}`),
  get: (id) => request(`/records/${id}`),
  create: (data) => request('/records', { method: 'POST', body: JSON.stringify(data) }),
  void: (id, reason) =>
    request(`/records/${id}/void`, { method: 'POST', body: JSON.stringify({ reason }) }),
  getObservation: (id) => request(`/records/observation/${id}`),
  reportAEFI: (data) => request('/records/aefi', { method: 'POST', body: JSON.stringify(data) }),
  listAEFI: (childId = '', severity = '') =>
    request(`/records/aefi/list?child_id=${childId}&severity=${severity}`),
}

export const stockApi = {
  listBatches: (vaccineId = '', showFrozen = true) =>
    request(`/stock/batches?vaccine_id=${vaccineId}&show_frozen=${showFrozen}`),
  getBatch: (id) => request(`/stock/batches/${id}`),
  getBatchByNumber: (batchNumber) => request(`/stock/batches/by-number/${batchNumber}`),
  createBatch: (data) =>
    request('/stock/batches', { method: 'POST', body: JSON.stringify(data) }),
  deduct: (data) => request('/stock/deduct', { method: 'POST', body: JSON.stringify(data) }),
  freeze: (id, reason = '') =>
    request(`/stock/batches/${id}/freeze?reason=${encodeURIComponent(reason)}`, { method: 'POST' }),
  unfreeze: (id) => request(`/stock/batches/${id}/unfreeze`, { method: 'POST' }),
  logs: (batchId = '') => request(`/stock/logs?batch_id=${batchId}`),
  summary: () => request('/stock/summary'),
}

export const statsApi = {
  vaccinationRates: (yearMonth = '') =>
    request(`/stats/vaccination-rates?year_month=${yearMonth}`),
  unvaccinatedList: (vaccineId = '', doseNumber = 0) =>
    request(`/stats/unvaccinated-list?vaccine_id=${vaccineId}&dose_number=${doseNumber}`),
  aefiRates: (yearMonth = '') => request(`/stats/aefi-rates?year_month=${yearMonth}`),
  monthlySummary: (yearMonth = '') =>
    request(`/stats/monthly-summary?year_month=${yearMonth}`),
}
