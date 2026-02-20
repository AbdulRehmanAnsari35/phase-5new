import { useState, useEffect } from 'react'
import { healthAPI, taskAPI } from './api'

function App() {
  const [services, setServices] = useState({
    task: { status: 'checking', health: null },
    reminder: { status: 'checking', health: null },
    recurring: { status: 'checking', health: null }
  })
  
  const [tasks, setTasks] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending'
  })
  
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    completed: 0,
    inProgress: 0
  })

  useEffect(() => {
    checkServiceHealth()
    loadTasks()
    
    const interval = setInterval(checkServiceHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  const checkServiceHealth = async () => {
    const servicesList = ['task', 'reminder', 'recurring']
    const newServices = { ...services }
    
    for (const service of servicesList) {
      try {
        const response = await healthAPI.check(service)
        newServices[service] = {
          status: 'online',
          health: response.data
        }
      } catch (error) {
        // Service is offline - this is expected for some services
        newServices[service] = {
          status: 'offline',
          health: null
        }
        console.log(`Service ${service} is offline or not responding`)
      }
    }
    
    setServices(newServices)
  }

  const loadTasks = async () => {
    try {
      const response = await taskAPI.getAll()
      const tasksList = response.data.tasks || []
      setTasks(tasksList)
      
      setStats({
        total: tasksList.length,
        pending: tasksList.filter(t => t.status === 'pending').length,
        completed: tasksList.filter(t => t.status === 'completed').length,
        inProgress: tasksList.filter(t => t.status === 'in-progress').length
      })
    } catch (error) {
      console.error('Error loading tasks:', error.message)
      // Set default empty state
      setStats({ total: 0, pending: 0, completed: 0, inProgress: 0 })
    }
  }

  const handleCreateTask = async (e) => {
    e.preventDefault()
    try {
      const response = await taskAPI.create(newTask)
      setTasks([...tasks, response.data.task])
      setShowModal(false)
      setNewTask({ title: '', description: '', priority: 'medium', status: 'pending' })
      loadTasks()
    } catch (error) {
      console.error('Error creating task:', error)
    }
  }

  const handleDeleteTask = async (id) => {
    if (confirm('Are you sure you want to delete this task?')) {
      try {
        await taskAPI.delete(id)
        setTasks(tasks.filter(t => t.id !== id))
        loadTasks()
      } catch (error) {
        console.error('Error deleting task:', error)
      }
    }
  }

  const handleStatusChange = async (id, newStatus) => {
    try {
      await taskAPI.update(id, { status: newStatus })
      loadTasks()
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark">
        <div className="container-fluid">
          <a className="navbar-brand" href="#">
            <i className="bi bi-cloud-check me-2"></i>
            Phase V Platform
          </a>
          <span className="navbar-text text-white">
            <i className="bi bi-activity me-2"></i>
            Task Management Dashboard
          </span>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container-fluid main-content">
        <div className="row">
          {/* Service Status */}
          <div className="col-12">
            <div className="card">
              <div className="card-header">
                <i className="bi bi-hdd-network me-2"></i>
                Service Status
              </div>
              <div className="card-body">
                {Object.entries(services).map(([name, data]) => (
                  <span 
                    key={name}
                    className={`service-status ${data.status === 'online' ? 'status-online' : 'status-offline'}`}
                  >
                    <span className={`status-dot ${data.status === 'online' ? 'online' : 'offline'}`}></span>
                    <strong>{name.charAt(0).toUpperCase() + name.slice(1)} Service</strong>
                    <span className="ms-2">
                      {data.status === 'online' ? '✓ Online' : '✗ Offline'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="row">
          <div className="col-xl-3 col-md-6">
            <div className="card stat-card primary">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col">
                    <div className="stat-number">{stats.total}</div>
                    <div className="stat-label">Total Tasks</div>
                  </div>
                  <div className="col-auto">
                    <i className="bi bi-list-task text-primary" style={{ fontSize: '2rem' }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-xl-3 col-md-6">
            <div className="card stat-card warning">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col">
                    <div className="stat-number">{stats.pending}</div>
                    <div className="stat-label">Pending</div>
                  </div>
                  <div className="col-auto">
                    <i className="bi bi-clock text-warning" style={{ fontSize: '2rem' }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-xl-3 col-md-6">
            <div className="card stat-card info">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col">
                    <div className="stat-number">{stats.inProgress}</div>
                    <div className="stat-label">In Progress</div>
                  </div>
                  <div className="col-auto">
                    <i className="bi bi-arrow-repeat text-info" style={{ fontSize: '2rem' }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-xl-3 col-md-6">
            <div className="card stat-card success">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col">
                    <div className="stat-number">{stats.completed}</div>
                    <div className="stat-label">Completed</div>
                  </div>
                  <div className="col-auto">
                    <i className="bi bi-check-circle text-success" style={{ fontSize: '2rem' }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tasks Section */}
        <div className="row">
          <div className="col-lg-8">
            <div className="card">
              <div className="card-header d-flex justify-content-between align-items-center">
                <span><i className="bi bi-kanban me-2"></i>Tasks</span>
                <button 
                  className="btn btn-sm btn-create"
                  onClick={() => setShowModal(true)}
                >
                  <i className="bi bi-plus-lg me-1"></i>
                  Create Task
                </button>
              </div>
              <div className="card-body">
                {tasks.length === 0 ? (
                  <div className="text-center text-muted py-5">
                    <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
                    <p className="mt-3">No tasks yet. Create your first task!</p>
                  </div>
                ) : (
                  tasks.map((task, index) => (
                    <div 
                      key={task.id || index}
                      className={`card task-item priority-${task.priority || 'medium'} p-3`}
                    >
                      <div className="row align-items-center">
                        <div className="col">
                          <h6 className="mb-1">{task.title || 'Untitled Task'}</h6>
                          <small className="text-muted">
                            {task.description || 'No description'}
                          </small>
                        </div>
                        <div className="col-auto">
                          <span className={`status-badge status-${task.status || 'pending'}`}>
                            {task.status || 'pending'}
                          </span>
                        </div>
                        <div className="col-auto">
                          <select 
                            className="form-select form-select-sm"
                            value={task.status || 'pending'}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            style={{ minWidth: '120px' }}
                          >
                            <option value="pending">Pending</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        </div>
                        <div className="col-auto">
                          <button 
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteTask(task.id)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Info Panel */}
          <div className="col-lg-4">
            <div className="card">
              <div className="card-header">
                <i className="bi bi-info-circle me-2"></i>
                Quick Info
              </div>
              <div className="card-body">
                <h6>API Endpoints</h6>
                <ul className="list-unstyled">
                  <li className="mb-2">
                    <code className="text-primary">GET /api/v1/tasks</code>
                  </li>
                  <li className="mb-2">
                    <code className="text-primary">POST /api/v1/tasks</code>
                  </li>
                  <li className="mb-2">
                    <code className="text-primary">PUT /api/v1/tasks/:id</code>
                  </li>
                  <li className="mb-2">
                    <code className="text-primary">DELETE /api/v1/tasks/:id</code>
                  </li>
                </ul>
                
                <hr />
                
                <h6>Service Ports</h6>
                <ul className="list-unstyled">
                  <li><strong>Task Service:</strong> 3001</li>
                  <li><strong>Reminder Service:</strong> 3002</li>
                  <li><strong>Recurring Service:</strong> 3003</li>
                  <li><strong>Frontend:</strong> 5173</li>
                </ul>
                
                <hr />
                
                <h6>Technology Stack</h6>
                <div>
                  <span className="badge bg-primary me-1">React</span>
                  <span className="badge bg-info me-1">Node.js</span>
                  <span className="badge bg-success me-1">TypeScript</span>
                  <span className="badge bg-warning me-1">Express</span>
                  <span className="badge bg-secondary">PostgreSQL</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Task Modal */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-plus-circle me-2"></i>
                  Create New Task
                </h5>
                <button 
                  type="button" 
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleCreateTask}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Title *</label>
                    <input 
                      type="text" 
                      className="form-control"
                      value={newTask.title}
                      onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                      required
                      placeholder="Enter task title"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-control"
                      rows="3"
                      value={newTask.description}
                      onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                      placeholder="Enter task description"
                    ></textarea>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Priority</label>
                      <select 
                        className="form-select"
                        value={newTask.priority}
                        onChange={(e) => setNewTask({...newTask, priority: e.target.value})}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Status</label>
                      <select 
                        className="form-select"
                        value={newTask.status}
                        onChange={(e) => setNewTask({...newTask, status: e.target.value})}
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-create">
                    <i className="bi bi-check-lg me-1"></i>
                    Create Task
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      
      {/* Modal Backdrop */}
      {showModal && <div className="modal-backdrop fade show"></div>}
    </div>
  )
}

export default App
