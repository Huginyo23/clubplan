import { useState, useEffect, memo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login, setToken, setUser } from '../api'

const SPORTS = ['⚽', '🏀', '🏐', '🎾', '🏈', '⚾', '🏓', '🏸', '🥅', '🏆']

const BALLS = Array.from({ length: 18 }, (_, i) => ({
  emoji: SPORTS[i % SPORTS.length],
  size: 32 + Math.random() * 40,
  left: Math.random() * 100,
  top: Math.random() * 100,
  delay: Math.random() * 8,
  duration: 14 + Math.random() * 12,
}))

const FloatingBalls = memo(function FloatingBalls() {
  return (
    <div className="floating-balls">
      {BALLS.map((b, i) => (
        <span
          key={i}
          className="floating-ball"
          style={{
            fontSize: b.size + 'px',
            left: b.left + '%',
            top: b.top + '%',
            animationDelay: b.delay + 's',
            animationDuration: b.duration + 's',
          }}
        >
          {b.emoji}
        </span>
      ))}
    </div>
  )
})

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(false)
  const [shake, setShake] = useState(false)
  const [focused, setFocused] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const saved = localStorage.getItem('clubplan_email')
    if (saved) {
      setEmail(saved)
      setRemember(true)
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setShake(false)
    const data = await login(email, password)
    setLoading(false)
    if (data.error) {
      setError('El email o la contraseña no son correctos')
      setShake(true)
      setTimeout(() => setShake(false), 500)
    } else {
      if (remember) localStorage.setItem('clubplan_email', email)
      else localStorage.removeItem('clubplan_email')
      setToken(data.token)
      setUser(data.usuario)
      navigate('/')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-gradient" />
        <div className="auth-mesh" />
        <FloatingBalls />
      </div>

      <div className="auth-container">
        <div className={'auth-card' + (shake ? ' login-shake' : '')}>
          <div className="auth-card-header">
            <img src="/logo-club.svg" alt="ClubPlan" className="auth-shield" />
            <h1 className="auth-title">ClubPlan</h1>
            <p className="auth-subtitle">Entra en tu cuenta para continuar</p>
          </div>

          {error && (
            <div className="login-error">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className={'auth-field' + (focused === 'email' ? ' auth-field-focus' : '')}>
              <label>Email</label>
              <div className="auth-input-wrap">
                <svg className="auth-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                </svg>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>

            <div className={'auth-field' + (focused === 'pass' ? ' auth-field-focus' : '')}>
              <label>Contraseña</label>
              <div className="auth-input-wrap">
                <svg className="auth-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocused('pass')}
                  onBlur={() => setFocused(null)}
                  placeholder="Tu contraseña"
                  required
                />
                <button
                  type="button"
                  className="auth-pass-toggle"
                  onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? 'Ocultar' : 'Mostrar'}
                >
                  {showPass ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <label className="auth-remember">
              <span className="custom-check">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              Recuérdame
            </label>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? (
                <span className="login-loading">
                  <span className="login-spinner" />
                  Entrando...
                </span>
              ) : (
                <>
                  Entrar
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <span>¿No tienes cuenta?</span>
            <Link to="/register" className="auth-link">Crear cuenta</Link>
          </div>

          <button type="button" className="admin-quick-login" onClick={async () => {
            setLoading(true)
            const data = await login('admin@clubplan.com', 'admin123')
            setLoading(false)
            if (data && !data.error) { setToken(data.token); setUser(data.usuario); navigate('/') }
          }}>
            Entrar como Admin
          </button>
        </div>
      </div>
    </div>
  )
}

export default Login
