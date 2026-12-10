import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register, setToken, setUser } from '../api'

const SPORTS = ['⚽', '🏀', '🏐', '🎾', '🏈', '⚾', '🏓', '🏸', '🥅', '🏆']

function FloatingBalls() {
  const balls = Array.from({ length: 18 }, (_, i) => {
    const emoji = SPORTS[i % SPORTS.length]
    const size = 32 + Math.random() * 40
    const left = Math.random() * 100
    const top = Math.random() * 100
    const delay = Math.random() * 8
    const duration = 14 + Math.random() * 12
    return (
      <span
        key={i}
        className="floating-ball"
        style={{
          fontSize: size + 'px',
          left: left + '%',
          top: top + '%',
          animationDelay: delay + 's',
          animationDuration: duration + 's',
        }}
      >
        {emoji}
      </span>
    )
  })
  return <div className="floating-balls">{balls}</div>
}

function Register() {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState('JUGADOR')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [shake, setShake] = useState(false)
  const [focused, setFocused] = useState(null)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setShake(false)
    const data = await register(nombre, email, password, rol)
    setLoading(false)
    if (data.error) {
      setError('Ha habido un error al crear la cuenta')
      setShake(true)
      setTimeout(() => setShake(false), 500)
    } else {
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
        <div className={'auth-card auth-card-register' + (shake ? ' login-shake' : '')}>
          <div className="auth-card-header">
            <div className="auth-logo-row">
              <span className="auth-logo-icon">⚡</span>
              <span className="auth-logo-text">ClubPlan</span>
            </div>
            <h1 className="auth-title">Únete al equipo</h1>
            <p className="auth-subtitle">Crea tu cuenta para empezar</p>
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
            <div className={'auth-field' + (focused === 'nombre' ? ' auth-field-focus' : '')}>
              <label>Nombre</label>
              <div className="auth-input-wrap">
                <svg className="auth-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                <input
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  onFocus={() => setFocused('nombre')}
                  onBlur={() => setFocused(null)}
                  placeholder="Tu nombre"
                  required
                />
              </div>
            </div>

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

            <div className={'auth-field' + (focused === 'rol' ? ' auth-field-focus' : '')}>
              <label>Rol</label>
              <div className="auth-input-wrap auth-select-wrap">
                <svg className="auth-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                <select
                  value={rol}
                  onChange={e => setRol(e.target.value)}
                  onFocus={() => setFocused('rol')}
                  onBlur={() => setFocused(null)}
                >
                  <option value="ENTRENADOR">Entrenador</option>
                  <option value="JUGADOR">Jugador</option>
                </select>
              </div>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? (
                <span className="login-loading">
                  <span className="login-spinner" />
                  Creando cuenta...
                </span>
              ) : (
                <>
                  Crear cuenta
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <span>¿Ya tienes cuenta?</span>
            <Link to="/login" className="auth-link">Iniciar sesión</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register
