import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPerfil, editarPerfil, getUser, setUser, avatarColor, getPerfilStats } from '../api'

function CircularProgress({ value, size = 120, stroke = 10, color = 'var(--primary)' }) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const [offset, setOffset] = useState(circumference)

  useEffect(() => {
    const timer = setTimeout(() => {
      setOffset(circumference - (value / 100) * circumference)
    }, 300)
    return () => clearTimeout(timer)
  }, [value, circumference])

  return (
    <svg width={size} height={size} className="circular-progress">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke="var(--borde)" strokeWidth={stroke} opacity="0.3" />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }} />
      <text x="50%" y="50%" textAnchor="middle" dy="0.35em"
        fill="var(--texto)" fontSize={size * 0.28} fontWeight="800">
        {value}%
      </text>
    </svg>
  )
}

function StatCard({ icon, label, value, delay = 0 }) {
  return (
    <div className="stat-card fade-in-up" style={{ animationDelay: `${delay}ms` }}>
      <span className="stat-icon">{icon}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

function Perfil() {
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [rol, setRol] = useState('')
  const [foto, setFoto] = useState(null)
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    Promise.all([getPerfil(), getPerfilStats()]).then(([perfil, statsData]) => {
      setNombre(perfil.nombre)
      setEmail(perfil.email)
      setRol(perfil.rol)
      setFoto(perfil.foto || null)
      setStats(statsData)
      setCargando(false)
    })
  }, [])

  function handleFoto(e) {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 500000) {
      setMensaje('La imagen no puede superar 500 KB')
      setTimeout(() => setMensaje(''), 3000)
      return
    }
    const reader = new FileReader()
    reader.onload = () => setFoto(reader.result)
    reader.readAsDataURL(file)
  }

  async function handleGuardar(e) {
    e.preventDefault()
    setGuardando(true)
    const data = await editarPerfil(nombre, password, foto)
    setGuardando(false)
    if (data.usuario) {
      setUser(data.usuario)
      setPassword('')
      setMensaje('Perfil actualizado correctamente')
      setTimeout(() => setMensaje(''), 3000)
    }
  }

  return (
    <div className="container">
      <button onClick={() => navigate('/')} className="btn btn-outline btn-back">
        &larr; Volver
      </button>

      <div className="page-header">
        <h2>Mi perfil</h2>
      </div>

      {cargando && (
        <div>
          <div className="skeleton" style={{ height: '200px', borderRadius: 'var(--radio-lg)', marginBottom: '20px' }} />
          <div className="skeleton-card skeleton" style={{ height: '250px' }} />
        </div>
      )}

      {!cargando && <div className="hero-banner hero-banner-center fade-in-up">
        <div className="perfil-avatar-wrap">
          {foto ? (
            <img src={foto} alt="Foto" className="perfil-avatar-img" />
          ) : (
            <div className="perfil-avatar-placeholder" style={{ background: avatarColor(nombre) }}>
              {nombre.charAt(0).toUpperCase()}
            </div>
          )}
          <label className="perfil-avatar-edit">
            &#9998;
            <input type="file" accept="image/*" onChange={handleFoto} style={{ display: 'none' }} />
          </label>
        </div>
        <h3 className="perfil-nombre">{nombre}</h3>
        <p className="perfil-email">{email}</p>
        <span className="perfil-rol">
          {rol === 'ENTRENADOR' ? 'Entrenador' : 'Jugador'}
        </span>
      </div>}

      {!cargando && stats && (
        <div className="stats-section fade-in-up" style={{ animationDelay: '100ms' }}>
          <h3 className="stats-title">Estadísticas</h3>
          <div className="stats-main">
            <div className="stats-chart">
              <CircularProgress value={stats.porcentaje} size={140} stroke={12}
                color="var(--accent, #1AAB9B)" />
              <p className="stats-chart-label">Asistencia</p>
            </div>
            <div className="stats-grid">
              <StatCard icon="✅" label="Confirmadas" value={stats.confirmados} delay={200} />
              <StatCard icon="❌" label="Rechazadas" value={stats.rechazados} delay={300} />
              <StatCard icon="⏳" label="Pendientes" value={stats.pendientes} delay={400} />
              <StatCard icon="🔥" label="Racha" value={stats.racha} delay={500} />
              <StatCard icon="👥" label="Equipos" value={stats.equipos} delay={600} />
              <StatCard icon="📋" label="Total" value={stats.total} delay={700} />
            </div>
          </div>
        </div>
      )}

      {!cargando && stats && stats.badges && stats.badges.length > 0 && (
        <div className="badges-section fade-in-up" style={{ animationDelay: '200ms' }}>
          <h3 className="stats-title">Logros</h3>
          <div className="badges-grid">
            {stats.badges.map((b, i) => (
              <div key={b.id} className="badge-card fade-in-up" style={{ animationDelay: `${300 + i * 100}ms` }}>
                <span className="badge-emoji">{b.emoji}</span>
                <span className="badge-nombre">{b.nombre}</span>
                <span className="badge-desc">{b.desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!cargando && stats && (!stats.badges || stats.badges.length === 0) && (
        <div className="badges-section badges-empty fade-in-up" style={{ animationDelay: '200ms' }}>
          <h3 className="stats-title">Logros</h3>
          <p className="badges-hint">Confirma convocatorias para desbloquear badges</p>
        </div>
      )}

      {!cargando && <div className="card fade-in-up" style={{ animationDelay: '400ms' }}>
        {mensaje && <p className="perfil-mensaje">{mensaje}</p>}
        <form onSubmit={handleGuardar}>
          <div className="form-group">
            <label>Nombre</label>
            <input value={nombre} onChange={e => setNombre(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input value={email} disabled className="input-disabled" />
          </div>
          <div className="form-group">
            <label>Nueva contraseña <span className="hint">(dejar vacío para no cambiar)</span></label>
            <div className="pass-wrap">
              <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Nueva contraseña" />
              <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}>
                {showPass ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      </div>}
    </div>
  )
}

export default Perfil
