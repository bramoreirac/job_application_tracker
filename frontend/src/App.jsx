import { useCallback, useEffect, useState } from 'react'
import './App.css'
import Login from './pages/Login.jsx'
import Applications from './pages/Applications.jsx'
import Register from './pages/Register.jsx'
import { Routes, Route, Navigate } from 'react-router'

function initialTheme() {
  try {
    const saved = localStorage.getItem('job-tracker-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // The system preference still works when storage is unavailable.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function App() {
  const [health, setHealth] = useState('Checking API…')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [token, setToken] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    try {
      localStorage.setItem('job-tracker-theme', nextTheme)
    } catch {
      // Switching still works for this session.
    }
  }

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
        <button type="button" className="theme-toggle" role="switch" aria-label="Dark mode" aria-checked={theme === 'dark'} onClick={toggleTheme} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          <span className="theme-toggle-indicator" aria-hidden="true" />
          <svg className="theme-icon theme-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
          </svg>
          <svg className="theme-icon theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.5 15.3A8.5 8.5 0 0 1 8.7 3.5a8.5 8.5 0 1 0 11.8 11.8Z" />
          </svg>
        </button>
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
