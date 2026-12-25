import { useCallback, useEffect, useState } from 'react'
import './App.css'
import Login from './pages/Login.jsx'
import Applications from './pages/Applications.jsx'
import Register from './pages/Register.jsx'
import { Routes, Route, Navigate } from 'react-router'

function App() {
  const [health, setHealth] = useState('Checking API…')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [token, setToken] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSessionExpired = useCallback(() => {
    setToken(null)
    setMessage('Your session has ended. Please sign in again.')
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function checkHealth() {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/health/`,
          { signal: controller.signal },
        )
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const data = await response.json()
        setHealth(data.status)
      } catch (error) {
        if (error.name !== 'AbortError') setHealth('API unavailable')
      }
    }
    checkHealth()
    return () => controller.abort()
  }, [])

  const handleLogout = async () => {
    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/auth/logout/`,
        {
          method: 'POST',
          headers: { Authorization: `Token ${token}` },
        },
      )

      if (!response.ok && response.status !== 401) {
        setError('Unable to sign out. Please try again.')
        return
      }

      setToken(null)
      setMessage(response.status === 401
        ? 'Your session has ended. Please sign in again.'
        : 'Signed out successfully.')
    } catch {
      setError('Unable to reach the server. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="health-page">
      <header className="site-header">
        <div className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="miter">
            <path d="M3 7.5h18v12H3zM8.5 7.5V4.5h7v3M3 12.5h18M10 12.5v2h4v-2" />
          </svg>
        </div>
        <div className="brand-copy"><span>YOUR CAREER WORKSPACE</span><h1>Job Tracker</h1></div>
        <p className="connection-status"><span className={health === 'ok' ? 'status-dot is-online' : 'status-dot'} aria-hidden="true" /> API: <strong>{health === 'ok' ? 'Connected' : health}</strong></p>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route
          path="/login"
          element={
            token ? (
              <Navigate to="/applications" replace />
            ) : (
              <Login
                message={message}
                setMessage={setMessage}
                onLogin={(newToken) => {
                  setToken(newToken)
                  setMessage('Signed in successfully.')
                }}
              />
            )
          }
        />
        <Route
          path="/applications"
          element={
            token ? (
              <Applications
                token={token}
                message={message}
                error={error}
                isSubmitting={isSubmitting}
                handleLogout={handleLogout}
                onSessionExpired={handleSessionExpired}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/register"
          element={
            token ? (
              <Navigate to="/applications" replace />
            ) : (
              <Register />
            )
          }
        />
      </Routes>
    </main>
  )
}

export default App
