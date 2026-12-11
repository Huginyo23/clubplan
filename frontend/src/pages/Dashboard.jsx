import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getEquipos, crearEquipo, eliminarEquipo, getUser, getTodasConvocatorias, getPendientes, avatarColor, getRankingEquipos, unirseEquipo } from '../api'
import DEPORTES from '../deportes'
import Modal from '../components/Modal'
import Onboarding from '../components/Onboarding'

function AnimatedNumber({ value, duration = 800 }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    if (value === 0) { setDisplay(0); return }
    const start = performance.now()
    let frame
    function step(now) {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(eased * value))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])
  return display
}

function useCountdown(targetDate) {
  const [timeLeft, setTimeLeft] = useState(() => calcDiff(targetDate))
  function calcDiff(date) {
    if (!date) return null
    const diff = new Date(date) - new Date()
    if (diff <= 0) return null
    return {
      dias: Math.floor(diff / (1000 * 60 * 60 * 24)),
      horas: Math.floor((diff / (1000 * 60 * 60)) % 24),
      min: Math.floor((diff / (1000 * 60)) % 60),
      seg: Math.floor((diff / 1000) % 60)
    }
  }
  useEffect(() => {
    if (!targetDate) return
    const id = setInterval(() => setTimeLeft(calcDiff(targetDate)), 1000)
    return () => clearInterval(id)
  }, [targetDate])
  return timeLeft
}

function Dashboard() {
  const [equipos, setEquipos] = useState([])
  const [nombre, setNombre] = useState('')
  const [deporte, setDeporte] = useState('futbol')
  const [creando, setCreando] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [modal, setModal] = useState({ visible: false, titulo: '', mensaje: '', onConfirm: null })
  const [aviso, setAviso] = useState('')
  const [proximas, setProximas] = useState([])
  const [pendientes, setPendientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [convsPorEquipo, setConvsPorEquipo] = useState({})
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem('onboarding_done'))
  const [rankingEquipos, setRankingEquipos] = useState([])
  const [codigoUnirse, setCodigoUnirse] = useState('')
  const [uniendose, setUniendose] = useState(false)
  const navigate = useNavigate()
  const user = getUser()
  const countdown = useCountdown(proximas[0]?.fecha)

  function mostrarAviso(msg) {
    setAviso(msg)
    setTimeout(() => setAviso(''), 2500)
  }

  useEffect(() => {
    Promise.all([
      getEquipos(),
      getTodasConvocatorias(),
      getPendientes(),
      getRankingEquipos()
    ]).then(([eqs, convs, pends, ranking]) => {
      if (Array.isArray(eqs)) setEquipos(eqs)
      if (Array.isArray(convs)) {
        const ahora = new Date()
        const futuras = convs
          .filter(c => new Date(c.fecha) >= ahora)
          .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
          .slice(0, 3)
        setProximas(futuras)
        const porEquipo = {}
        convs.forEach(c => {
          if (!porEquipo[c.equipoId]) porEquipo[c.equipoId] = { total: 0, futuras: 0 }
          porEquipo[c.equipoId].total++
          if (new Date(c.fecha) >= ahora) porEquipo[c.equipoId].futuras++
        })
        setConvsPorEquipo(porEquipo)
      }
      if (Array.isArray(pends)) {
        setPendientes(pends.slice(0, 5))
        const lastCount = parseInt(localStorage.getItem('last_pendientes_count') || '0')
        if (pends.length > lastCount && 'Notification' in window && Notification.permission === 'granted') {
          new Notification('ClubPlan', { body: `Tienes ${pends.length} convocatorias pendientes`, icon: '/logo.webp' })
        }
        localStorage.setItem('last_pendientes_count', String(pends.length))
      }
      if (Array.isArray(ranking)) setRankingEquipos(ranking)
      if (Array.isArray(convs)) {
        const ahora = Date.now()
        const dosHoras = 2 * 60 * 60 * 1000
        const proximas2h = convs.filter(c => {
          const t = new Date(c.fecha).getTime()
          return t > ahora && t - ahora < dosHoras
        })
        const notificadas = JSON.parse(localStorage.getItem('notificadas_conv') || '[]')
        proximas2h.forEach(c => {
          if (!notificadas.includes(c.id) && 'Notification' in window && Notification.permission === 'granted') {
            const mins = Math.round((new Date(c.fecha).getTime() - ahora) / 60000)
            new Notification('Recordatorio ClubPlan', { body: `"${c.titulo}" empieza en ${mins} minutos`, icon: '/logo.webp' })
            notificadas.push(c.id)
          }
        })
        localStorage.setItem('notificadas_conv', JSON.stringify(notificadas.slice(-50)))
      }
      setCargando(false)
    })
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  async function handleCrear(e) {
    e.preventDefault()
    const res = await crearEquipo(nombre, deporte)
    if (res?.error) { mostrarAviso(res.error); return }
    setNombre('')
    setDeporte('futbol')
    setCreando(false)
    getEquipos().then(data => { if (Array.isArray(data)) setEquipos(data) })
    mostrarAviso('Equipo creado')
  }

  function handleEliminar(e, equipoId) {
    e.stopPropagation()
    setModal({
      visible: true, titulo: 'Eliminar equipo', mensaje: '¿Estás seguro de que quieres eliminar este equipo?', tipo: 'danger',
      onConfirm: async () => {
        setModal(m => ({ ...m, visible: false }))
        const res = await eliminarEquipo(equipoId)
        if (res?.error) { mostrarAviso(res.error); return }
        getEquipos().then(data => { if (Array.isArray(data)) setEquipos(data) })
        mostrarAviso('Equipo eliminado')
      }
    })
  }

  function formatFecha(fecha) {
    const d = new Date(fecha)
    const hoy = new Date()
    const manana = new Date()
    manana.setDate(hoy.getDate() + 1)
    const opciones = { hour: '2-digit', minute: '2-digit' }
    if (d.toDateString() === hoy.toDateString()) return 'Hoy, ' + d.toLocaleTimeString('es-ES', opciones)
    if (d.toDateString() === manana.toDateString()) return 'Mañana, ' + d.toLocaleTimeString('es-ES', opciones)
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('es-ES', opciones)
  }

  const hora = new Date().getHours()
  const saludo = hora < 14 ? 'Buenos días' : hora < 21 ? 'Buenas tardes' : 'Buenas noches'
  const totalJugadores = equipos.reduce((acc, e) => acc + (e.jugadores?.length || 0), 0)

  return (
    <div className="container">
      {aviso && <div className="aviso-toast">{aviso}</div>}
      <div className="hero-banner hero-banner-avatar">
        <div className="hero-avatar" style={{ background: avatarColor(user?.nombre || '') }}>
          {user?.foto ? <img src={user.foto} alt="" className="hero-avatar-img" /> : (user?.nombre?.charAt(0).toUpperCase() || 'U')}
        </div>
        <div className="hero-text">
          <p className="hero-saludo">{saludo}</p>
          <h2 className="hero-nombre">{user?.nombre || 'Usuario'}</h2>
          <p className="hero-info">
            {equipos.length} {equipos.length === 1 ? 'equipo' : 'equipos'} &middot; {totalJugadores} jugadores
          </p>
        </div>
      </div>

      <div className="stat-cards">
        <div className="stat-card stat-card-purple stagger-item">
          <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"/></svg>
          <div className="stat-number"><AnimatedNumber value={equipos.length} /></div>
          <p>{equipos.length === 1 ? 'Equipo' : 'Equipos'}</p>
        </div>
        <div className="stat-card stat-card-teal stagger-item">
          <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg>
          <div className="stat-number"><AnimatedNumber value={totalJugadores} /></div>
          <p>Jugadores</p>
        </div>
        <div className="stat-card stat-card-amber stagger-item">
          <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"/></svg>
          <div className="stat-number"><AnimatedNumber value={proximas.length} /></div>
          <p>Próximas</p>
        </div>
      </div>

      {!cargando && proximas.length > 0 && countdown && (
        <div className="countdown-banner" onClick={() => navigate('/convocatoria/' + proximas[0].id)} style={{ cursor: 'pointer' }}>
          <div className="countdown-label">Próximo evento</div>
          <div className="countdown-titulo">{proximas[0].titulo}</div>
          <div className="countdown-meta">{proximas[0].equipoNombre} · {proximas[0].lugar || 'Sin lugar'}</div>
          <div className="countdown-grid">
            <div className="countdown-item">
              <span className="countdown-num">{countdown.dias}</span>
              <span className="countdown-unit">días</span>
            </div>
            <div className="countdown-item">
              <span className="countdown-num">{countdown.horas}</span>
              <span className="countdown-unit">horas</span>
            </div>
            <div className="countdown-item">
              <span className="countdown-num">{countdown.min}</span>
              <span className="countdown-unit">min</span>
            </div>
            <div className="countdown-item">
              <span className="countdown-num">{countdown.seg}</span>
              <span className="countdown-unit">seg</span>
            </div>
          </div>
        </div>
      )}

      {!cargando && proximas.length > 0 && (
        <div className="dashboard-section reveal-on-scroll">
          <h3 className="section-title">Próximas convocatorias</h3>
          {proximas.map((c, i) => (
            <div key={c.id} className="card card-clickable stagger-item dashboard-conv-card" onClick={() => navigate('/convocatoria/' + c.id)} style={{ animationDelay: `${i * 50}ms` }}>
              <div className="dashboard-conv-row">
                <div>
                  <div className="dashboard-conv-titulo">{c.titulo}</div>
                  <div className="dashboard-conv-meta">{c.equipoNombre} &middot; {c.lugar || 'Sin lugar'}</div>
                </div>
                <div className="dashboard-conv-fecha">{formatFecha(c.fecha)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!cargando && pendientes.length > 0 && (
        <div className="dashboard-section reveal-on-scroll">
          <h3 className="section-title">Pendientes de confirmar</h3>
          {pendientes.map((c, i) => (
            <div key={c.id} className="card card-clickable stagger-item dashboard-conv-card" onClick={() => navigate('/convocatoria/' + c.id)} style={{ animationDelay: `${i * 50}ms` }}>
              <div className="dashboard-conv-row">
                <div>
                  <div className="dashboard-conv-titulo">{c.titulo}</div>
                  <div className="dashboard-conv-meta">{c.equipoNombre}</div>
                </div>
                <span className="badge badge-pendiente">Pendiente</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="quick-links">
        <div className="quick-link stagger-item" onClick={() => navigate('/calendario')}>
          <svg className="quick-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z"/></svg>
          <span>Calendario</span>
        </div>
        <div className="quick-link stagger-item" onClick={() => navigate('/perfil')}>
          <svg className="quick-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          <span>Mi perfil</span>
        </div>
        {user?.rol === 'ENTRENADOR' && (
          <div className="quick-link stagger-item" onClick={() => setCreando(true)}>
            <svg className="quick-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 4.5v15m7.5-7.5h-15"/></svg>
            <span>Crear equipo</span>
          </div>
        )}
        <div className="quick-link stagger-item" onClick={() => setUniendose(!uniendose)}>
          <svg className="quick-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z"/></svg>
          <span>Unirse a equipo</span>
        </div>
      </div>

      {uniendose && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '12px' }}>Unirse con código de invitación</h3>
          <form className="inline-form" onSubmit={async e => {
            e.preventDefault()
            if (!codigoUnirse.trim()) return
            const res = await unirseEquipo(codigoUnirse.trim())
            if (res?.error) { mostrarAviso(res.error); return }
            setCodigoUnirse('')
            setUniendose(false)
            getEquipos().then(setEquipos)
            mostrarAviso(res.mensaje || 'Te has unido al equipo')
          }}>
            <input value={codigoUnirse} onChange={e => setCodigoUnirse(e.target.value.toUpperCase())} placeholder="Código de invitación (ej: A1B2C3D4)" required className="inline-input" style={{ flex: 1, letterSpacing: '2px', fontWeight: 700, textTransform: 'uppercase' }} maxLength={8} />
            <button type="submit" className="btn btn-primary">Unirme</button>
          </form>
        </div>
      )}

      <div className="search-bar-wrap">
        <svg className="search-bar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input className="search-bar-input" placeholder="Buscar equipos, jugadores, convocatorias..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
        {busqueda && <button className="search-bar-clear" onClick={() => setBusqueda('')}>&times;</button>}
      </div>

      <div className="flex-between">
        <h3 className="section-title">Mis equipos</h3>
        {user?.rol === 'ENTRENADOR' && (
          <button className="btn btn-primary btn-sm" onClick={() => setCreando(!creando)}>
            {creando ? 'Cancelar' : '+ Nuevo equipo'}
          </button>
        )}
      </div>

      {creando && (
        <form onSubmit={handleCrear} className="card crear-form">
          <div className="crear-form-row">
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label>Nombre del equipo</label>
              <input placeholder="Ej: Juvenil A" value={nombre} onChange={e => setNombre(e.target.value)} required />
            </div>
            <div className="form-group crear-form-deporte" style={{ marginBottom: 0 }}>
              <label>Deporte</label>
              <select value={deporte} onChange={e => setDeporte(e.target.value)}>
                {Object.entries(DEPORTES).map(([key, d]) => (
                  <option key={key} value={key}>{d.emoji} {d.nombre}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Crear equipo</button>
        </form>
      )}

      {cargando && (
        <div className="grid" style={{ marginTop: '14px' }}>
          {[1,2,3].map(i => (
            <div key={i} className="skeleton-card skeleton" style={{ height: '100px' }} />
          ))}
        </div>
      )}

      <div className="grid" style={{ marginTop: '14px' }}>
        {!cargando && equipos.filter(eq => {
          if (!busqueda.trim()) return true
          const q = busqueda.toLowerCase()
          if (eq.nombre.toLowerCase().includes(q)) return true
          if ((DEPORTES[eq.deporte]?.nombre || '').toLowerCase().includes(q)) return true
          if (eq.jugadores?.some(j => j.nombre.toLowerCase().includes(q))) return true
          return false
        }).map((equipo, i) => {
          const stats = convsPorEquipo[equipo.id]
          const jugadores = equipo.jugadores || []
          const deporteColor = DEPORTES[equipo.deporte]?.color || DEPORTES.futbol.color
          return (
            <div key={equipo.id} className="card card-clickable equipo-card-v2 stagger-item" onClick={() => navigate('/equipo/' + equipo.id)} style={{ borderLeft: `4px solid ${deporteColor}`, animationDelay: `${i * 50}ms` }}>
              <div className="equipo-card-layout">
                {equipo.escudo ? (
                  <img src={equipo.escudo} alt="" className="card-icon-escudo" />
                ) : (
                  <div className="card-icon" style={{ background: deporteColor + '18', color: deporteColor }}>
                    {DEPORTES[equipo.deporte]?.emoji || DEPORTES.futbol.emoji}
                  </div>
                )}
                <div className="equipo-card-info">
                  <h3>{equipo.nombre}</h3>
                  <p>{DEPORTES[equipo.deporte]?.nombre || 'Fútbol'} &middot; {jugadores.length} jugadores</p>
                </div>
              </div>
              <div className="equipo-card-footer">
                {jugadores.length > 0 && (
                  <div className="avatar-stack">
                    {jugadores.slice(0, 4).map(j => (
                      <div key={j.id} className="avatar-stack-item" style={{ background: avatarColor(j.nombre) }}>
                        {j.nombre.charAt(0).toUpperCase()}
                      </div>
                    ))}
                    {jugadores.length > 4 && <div className="avatar-stack-item avatar-stack-more">+{jugadores.length - 4}</div>}
                  </div>
                )}
                {stats?.futuras > 0 && (
                  <span className="equipo-card-badge" style={{ color: deporteColor, background: deporteColor + '12' }}>{stats.futuras} próx.</span>
                )}
              </div>
              {user?.rol === 'ENTRENADOR' && equipo.entrenador?.id === user?.id && (
                <button className="equipo-card-delete" onClick={e => handleEliminar(e, equipo.id)} title="Eliminar equipo">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16"><path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                </button>
              )}
            </div>
          )
        })}
      </div>
      {!cargando && equipos.length === 0 && !creando && (
        <div className="empty-state">
          <div className="empty-icon">&#9917;</div>
          <p>No tienes equipos todavía</p>
          {user?.rol === 'ENTRENADOR' && (
            <button className="btn btn-primary" onClick={() => setCreando(true)} style={{ marginTop: '16px' }}>
              Crear mi primer equipo
            </button>
          )}
        </div>
      )}

      {rankingEquipos.length > 1 && (
        <div className="dashboard-section reveal-on-scroll">
          <h3 className="section-title">Ranking de equipos</h3>
          <div className="ranking-global-list">
            {rankingEquipos.map((eq, i) => {
              const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null
              return (
                <div key={eq.id} className={'card card-clickable ranking-global-item stagger-item' + (i === 0 ? ' ranking-global-top' : '')} onClick={() => navigate('/equipo/' + eq.id)} style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="ranking-global-pos">{medal || (i + 1)}</div>
                  <div className="ranking-global-info">
                    <div className="ranking-global-name">{eq.nombre}</div>
                    <div className="ranking-global-meta">{eq.jugadores} jugadores · {eq.convocatorias} convocatorias</div>
                  </div>
                  <div className="ranking-global-bar-wrap">
                    <div className="ranking-global-bar" style={{ width: eq.porcentaje + '%', background: eq.color || 'var(--primary)' }} />
                  </div>
                  <div className="ranking-global-pct"><AnimatedNumber value={eq.porcentaje} />%</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {showOnboarding && (
        <Onboarding onFinish={() => { localStorage.setItem('onboarding_done', '1'); setShowOnboarding(false) }} />
      )}

      <Modal
        visible={modal.visible}
        titulo={modal.titulo}
        mensaje={modal.mensaje}
        tipo={modal.tipo}
        onConfirm={modal.onConfirm}
        onCancel={() => setModal(m => ({ ...m, visible: false }))}
      />
    </div>
  )
}

export default Dashboard
