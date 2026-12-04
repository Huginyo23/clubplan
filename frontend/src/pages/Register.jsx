import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register, setToken, setUser } from '../api'

function Register() {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState('JUGADOR')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [shake, setShake] = useState(false)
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
          <h2 className="login-form-title">Crear cuenta</h2>
          <p className="login-form-subtitle">Regístrate para empezar a gestionar tu equipo</p>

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
              <label>Nombre</label>
              <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre" required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" required />
            </div>
            <div className="form-group">
              <label>Contraseña</label>
              <div className="pass-wrap">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Tu contraseña" required />
                <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}>
                  {showPass ? 'Ocultar' : 'Ver'}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label>Rol</label>
              <select value={rol} onChange={e => setRol(e.target.value)}>
                <option value="ENTRENADOR">Entrenador</option>
                <option value="JUGADOR">Jugador</option>
              </select>
            </div>
            <button type="submit" className="btn btn-login" disabled={loading}>
              {loading ? (
                <span className="login-loading">
                  <span className="login-spinner" />
                  Creando cuenta...
                </span>
              ) : 'Registrarme'}
            </button>
          </form>
          <div className="login-divider"><span>o</span></div>
          <p className="login-register">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
