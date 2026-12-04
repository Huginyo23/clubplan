import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getEquipos, crearEquipo, eliminarEquipo, getUser, getTodasConvocatorias, getPendientes, avatarColor } from '../api'
import DEPORTES from '../deportes'
import Modal from '../components/Modal'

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
  const [convsPorEquipo, setConvsPorEquipo] = useState({})
  const navigate = useNavigate()
  const user = getUser()

  function mostrarAviso(msg) {
    setAviso(msg)
    setTimeout(() => setAviso(''), 2500)
  }

  useEffect(() => {
    Promise.all([
      getEquipos(),
      getTodasConvocatorias(),
      getPendientes()
    ]).then(([eqs, convs, pends]) => {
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
      if (Array.isArray(pends)) setPendientes(pends.slice(0, 5))
      setCargando(false)
    })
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
      <div className="hero-banner" style={{ position: 'relative' }}>
        <p className="hero-saludo">{saludo}</p>
        <h2 className="hero-nombre">{user?.nombre || 'Usuario'}</h2>
        <p className="hero-info">
          {equipos.length} {equipos.length === 1 ? 'equipo' : 'equipos'} &middot; {totalJugadores} jugadores
        </p>
      </div>

      <div className="stat-cards">
        <div className="stat-card stagger-item">
          <div className="stat-number" style={{ color: 'var(--primary)' }}>{equipos.length}</div>
          <p>{equipos.length === 1 ? 'Equipo' : 'Equipos'}</p>
        </div>
        <div className="stat-card stagger-item">
          <div className="stat-number" style={{ color: 'var(--accent)' }}>{totalJugadores}</div>
          <p>Jugadores</p>
        </div>
        <div className="stat-card stagger-item">
          <div className="stat-number" style={{ color: 'var(--amarillo)' }}>{proximas.length}</div>
          <p>Próximas</p>
        </div>
      </div>

      {!cargando && proximas.length > 0 && (
        <div className="dashboard-section">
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
        <div className="dashboard-section">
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

      <div style={{ marginBottom: '24px' }}>
        <button className="btn btn-outline" onClick={() => navigate('/calendario')}>
          &#128197; Ver calendario
        </button>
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
        {!cargando && equipos.map((equipo, i) => {
          const stats = convsPorEquipo[equipo.id]
          const jugadores = equipo.jugadores || []
          return (
            <div key={equipo.id} className="card card-clickable stagger-item" onClick={() => navigate('/equipo/' + equipo.id)} style={{ position: 'relative', animationDelay: `${i * 50}ms` }}>
              <div className="equipo-card-layout">
                <div className="card-icon card-icon-purple">
                  {DEPORTES[equipo.deporte]?.emoji || DEPORTES.futbol.emoji}
                </div>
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
                  <span className="equipo-card-badge">{stats.futuras} próx.</span>
                )}
              </div>
              {user?.rol === 'ENTRENADOR' && equipo.entrenador?.id === user?.id && (
                <button className="btn btn-danger btn-corner" onClick={e => handleEliminar(e, equipo.id)}>
                  Eliminar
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
