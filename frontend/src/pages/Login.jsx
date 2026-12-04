import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login, setToken, setUser } from '../api'

function EyeIcon({ open }) {
  if (open) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  )
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  )
}

function EmailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(false)
  const [shake, setShake] = useState(false)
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
    <div className="login-split">
      <div className="login-brand">
        <div className="login-brand-content">
          <div className="login-brand-logo">
            <img src="/logo.webp" alt="ClubPlan" />
          </div>
          <h1 className="login-brand-title">ClubPlan</h1>
          <p className="login-brand-desc">Gestiona tus equipos, convocatorias y asistencia en un solo lugar.</p>
          <div className="login-brand-features">
            <div className="login-feature">
              <svg className="login-feature-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Convocatorias en segundos</span>
            </div>
            <div className="login-feature">
              <svg className="login-feature-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Control de asistencia</span>
            </div>
            <div className="login-feature">
              <svg className="login-feature-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Seguimiento de ligas</span>
            </div>
          </div>
        </div>
        <p className="login-brand-footer">ClubPlan &copy; 2026</p>
      </div>

      <div className="login-form-side">
        <div className={'login-form-wrap' + (shake ? ' login-shake' : '')}>
          <h2 className="login-form-title">Iniciar sesión</h2>
          <p className="login-form-subtitle">Introduce tus credenciales para continuar</p>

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

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <div className="input-with-icon">
                <span className="input-icon"><EmailIcon /></span>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" required />
              </div>
            </div>
            <div className="form-group">
              <label>Contraseña</label>
              <div className="input-with-icon">
                <span className="input-icon"><LockIcon /></span>
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Tu contraseña" required />
                <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)} aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  <EyeIcon open={showPass} />
                </button>
              </div>
            </div>
            <label className="remember-label">
              <span className="custom-check">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              Recuérdame
            </label>
            <button type="submit" className="btn btn-login" disabled={loading}>
              {loading ? (
                <span className="login-loading">
                  <span className="login-spinner" />
                  Entrando...
                </span>
              ) : 'Entrar'}
            </button>
          </form>
          <div className="login-divider"><span>o</span></div>
          <p className="login-register">
            ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
