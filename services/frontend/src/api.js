import axios from 'axios'

const API_BASE_URL = 'http://localhost:3001/api/v1'

const API = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 5000
})

export const taskAPI = {
  getAll: () => API.get('/tasks'),
  getById: (id) => API.get(`/tasks/${id}`),
  create: (data) => API.post('/tasks', data),
  update: (id, data) => API.put(`/tasks/${id}`, data),
  delete: (id) => API.delete(`/tasks/${id}`)
}

export const healthAPI = {
  check: (service) => {
    const ports = {
      'task': 3001,
      'reminder': 3004,
      'recurring': 3003,
      'websocket': 3005
    }
    return axios.get(`http://localhost:${ports[service]}/health`, { timeout: 3000 })
  }
}

export default API
