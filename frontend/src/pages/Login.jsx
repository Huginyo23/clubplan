import { useState, useLayoutEffect, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login, setToken, setUser } from '../api'

const BALL_IMAGES = ['/balls/soccer.png', '/balls/basketball.png', '/balls/tennis.png', '/balls/volleyball.png', '/balls/football.png', '/balls/baseball.png']

const BALLS = [
  { size: 120, speed: 2.5, rot: 1.2 },
  { size: 140, speed: 3, rot: -1 },
  { size: 110, speed: 2.8, rot: 1.4 },
  { size: 130, speed: 2.2, rot: 0.9 },
  { size: 105, speed: 3.2, rot: -1.3 },
  { size: 100, speed: 3.5, rot: 1.5 },
]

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
  const containerRef = useRef(null)
  const cardRef = useRef(null)
  const iconRefs = useRef([])
  const dataRef = useRef([])

  function getCardBounds(c, cardEl) {
    const cR = c.getBoundingClientRect()
    const eR = cardEl.getBoundingClientRect()
    return {
      left: eR.left - cR.left - 30,
      top: eR.top - cR.top - 30,
      right: eR.right - cR.left + 30,
      bottom: eR.bottom - cR.top + 30,
    }
  }

  useLayoutEffect(() => {
    const c = containerRef.current
    const cardEl = cardRef.current
    if (!c || !cardEl) return
    const w = c.clientWidth
    const h = c.clientHeight
    const cb = getCardBounds(c, cardEl)

    dataRef.current = BALLS.map((b, i) => {
      let x, y, tries = 0
      do {
        x = Math.random() * (w - b.size)
        y = Math.random() * (h - b.size)
        tries++
      } while (tries < 100 && x + b.size > cb.left && x < cb.right && y + b.size > cb.top && y < cb.bottom)

      const angle = (Math.PI * 2 / BALLS.length) * i + Math.random() * 0.5
      return {
        x, y,
        dx: Math.cos(angle) * b.speed,
        dy: Math.sin(angle) * b.speed,
        r: Math.random() * 360,
        dr: b.rot,
        size: b.size,
      }
    })

    dataRef.current.forEach((d, i) => {
      if (iconRefs.current[i])
        iconRefs.current[i].style.transform = 'translate(' + d.x + 'px,' + d.y + 'px) rotate(' + d.r + 'deg)'
    })

    let frameId
    function tick() {
      const c = containerRef.current
      const cardEl = cardRef.current
      if (!c || !cardEl) return
      const w = c.clientWidth
      const h = c.clientHeight
      const cb = getCardBounds(c, cardEl)

      dataRef.current.forEach((d, i) => {
        let nx = d.x + d.dx
        let ny = d.y + d.dy
        d.r += d.dr

        if (nx <= 0) { nx = 0; d.dx = Math.abs(d.dx) }
        if (nx >= w - d.size) { nx = w - d.size; d.dx = -Math.abs(d.dx) }
        if (ny <= 0) { ny = 0; d.dy = Math.abs(d.dy) }
        if (ny >= h - d.size) { ny = h - d.size; d.dy = -Math.abs(d.dy) }

        if (nx + d.size > cb.left && nx < cb.right && ny + d.size > cb.top && ny < cb.bottom) {
          const inX = d.x + d.size > cb.left && d.x < cb.right
          const inY = d.y + d.size > cb.top && d.y < cb.bottom
          if (!inX) {
            d.dx = -d.dx
            nx = d.x + d.dx
          }
          if (!inY) {
            d.dy = -d.dy
            ny = d.y + d.dy
          }
          if (inX && inY) {
            d.dx = -d.dx
            d.dy = -d.dy
            nx = d.x + d.dx
            ny = d.y + d.dy
          }
        }

        d.x = nx
        d.y = ny

        if (iconRefs.current[i])
          iconRefs.current[i].style.transform = 'translate(' + d.x + 'px,' + d.y + 'px) rotate(' + d.r + 'deg)'
      })

      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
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
    <div className="login-bg" ref={containerRef}>
      {BALLS.map((b, i) => (
        <div key={i} ref={el => iconRefs.current[i] = el} className="bouncing-icon">
          <img src={BALL_IMAGES[i]} alt="" width={b.size} height={b.size} draggable="false" />
        </div>
      ))}

      <div className={'login-card' + (shake ? ' login-shake' : '')} ref={cardRef}>
        <div className="login-card-header">
          <div className="login-logo-circle">
            <img
              src="/logo.webp"
              alt="ClubPlan"
              className={loading ? 'login-logo-spin' : ''}
              style={{ width: '48px', height: '48px', objectFit: 'contain' }}
            />
          </div>
          <div className="login-card-title">ClubPlan</div>
          <div className="login-card-tagline">Gestiona tus equipos y convocatorias</div>
        </div>
        <div className="login-card-body">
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
