import { useState, useEffect } from 'react'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:3001/api/v1'

const API = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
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
      'reminder': 3002,
      'recurring': 3003
    }
    return axios.get(`http://localhost:${ports[service]}/health`)
  }
}

export default API
