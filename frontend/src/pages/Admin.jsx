import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUser, adminStats, adminUsuarios, adminEquipos, adminConvocatorias, adminMultas, adminEliminarUsuario, adminCambiarRol, avatarColor } from '../api'

const DEPORTES_EMOJI = { futbol: '⚽', baloncesto: '🏀', balonmano: '🤾', voleibol: '🏐', hockey: '🏑', rugby: '🏉', tenis: '🎾', padel: '🏓', natacion: '🏊', atletismo: '🏃', otro: '🏆' }

function Admin() {
  const navigate = useNavigate()
  const user = getUser()
  const [tab, setTab] = useState('resumen')
  const [stats, setStats] = useState(null)
  const [usuarios, setUsuarios] = useState([])
  const [equipos, setEquipos] = useState([])
  const [convocatorias, setConvocatorias] = useState([])
  const [multas, setMultas] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!user || user.email !== 'admin@clubplan.com') {
      navigate('/')
      return
    }
    cargarTodo()
  }, [])

  async function cargarTodo() {
    setCargando(true)
    const [s, u, e, c, m] = await Promise.all([
      adminStats(), adminUsuarios(), adminEquipos(), adminConvocatorias(), adminMultas()
    ])
    if (s && !s.error) setStats(s)
    if (u && !u.error) setUsuarios(u)
    if (e && !e.error) setEquipos(e)
    if (c && !c.error) setConvocatorias(c)
    if (m && !m.error) setMultas(m)
    setCargando(false)
  }

  async function handleCambiarRol(id, rolActual) {
    const nuevoRol = rolActual === 'ENTRENADOR' ? 'JUGADOR' : 'ENTRENADOR'
    const res = await adminCambiarRol(id, nuevoRol)
    if (res && !res.error) {
      setUsuarios(prev => prev.map(u => u.id === id ? { ...u, rol: nuevoRol } : u))
    }
  }

  async function handleEliminarUsuario(id, nombre) {
    if (!confirm('¿Eliminar usuario "' + nombre + '"? Se borrará de todos los equipos.')) return
    const res = await adminEliminarUsuario(id)
    if (res && !res.error) {
      setUsuarios(prev => prev.filter(u => u.id !== id))
      setStats(prev => prev ? { ...prev, totalUsuarios: prev.totalUsuarios - 1 } : prev)
    }
  }

  function formatFecha(f) {
    if (!f) return '-'
    return new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const filtrar = (lista, campos) => {
    if (!busqueda.trim()) return lista
    const q = busqueda.toLowerCase()
    return lista.filter(item => campos.some(c => String(item[c] || '').toLowerCase().includes(q)))
  }

  if (cargando) return <div className="dashboard"><div className="loading-spinner"></div></div>

  const tabs = [
    { id: 'resumen', label: 'Resumen', icon: '📊' },
    { id: 'usuarios', label: 'Usuarios', icon: '👥' },
    { id: 'equipos', label: 'Equipos', icon: '⚽' },
    { id: 'convocatorias', label: 'Convocatorias', icon: '📅' },
    { id: 'multas', label: 'Multas', icon: '💰' }
  ]

  return (
    <div className="dashboard admin-page">
      <div className="admin-header">
        <h2>Panel de Administración</h2>
        <span className="admin-badge">ADMIN</span>
      </div>

      <div className="admin-tabs">
        {tabs.map(t => (
          <button key={t.id} className={'admin-tab' + (tab === t.id ? ' admin-tab-active' : '')} onClick={() => { setTab(t.id); setBusqueda('') }}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {tab !== 'resumen' && (
        <div className="admin-search">
          <input type="text" placeholder="Buscar..." value={busqueda} onChange={e => setBusqueda(e.target.value)} className="admin-search-input" />
          {busqueda && <button className="admin-search-clear" onClick={() => setBusqueda('')}>✕</button>}
        </div>
      )}

      {tab === 'resumen' && stats && (
        <div className="admin-section">
          <div className="admin-stats-grid">
            <div className="admin-stat-card admin-stat-usuarios">
              <div className="admin-stat-numero">{stats.totalUsuarios}</div>
              <div className="admin-stat-label">Usuarios</div>
              <div className="admin-stat-detalle">{stats.entrenadores} entrenadores · {stats.jugadores} jugadores</div>
            </div>
            <div className="admin-stat-card admin-stat-equipos">
              <div className="admin-stat-numero">{stats.totalEquipos}</div>
              <div className="admin-stat-label">Equipos</div>
            </div>
            <div className="admin-stat-card admin-stat-convocatorias">
              <div className="admin-stat-numero">{stats.totalConvocatorias}</div>
              <div className="admin-stat-label">Convocatorias</div>
            </div>
            <div className="admin-stat-card admin-stat-ligas">
              <div className="admin-stat-numero">{stats.totalLigas}</div>
              <div className="admin-stat-label">Ligas</div>
            </div>
            <div className="admin-stat-card admin-stat-encuestas">
              <div className="admin-stat-numero">{stats.totalEncuestas}</div>
              <div className="admin-stat-label">Encuestas</div>
            </div>
            <div className="admin-stat-card admin-stat-multas">
              <div className="admin-stat-numero">{stats.totalMultas}</div>
              <div className="admin-stat-label">Multas</div>
            </div>
          </div>

          <h3 className="admin-subtitle">Últimas convocatorias</h3>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr><th>Título</th><th>Equipo</th><th>Fecha</th><th>Asistencia</th></tr>
              </thead>
              <tbody>
                {convocatorias.slice(0, 5).map(c => (
                  <tr key={c.id} className="admin-table-row-clickable" onClick={() => navigate('/convocatoria/' + c.id)}>
                    <td>{c.titulo}</td>
                    <td>{c.equipoNombre}</td>
                    <td>{formatFecha(c.fecha)}</td>
                    <td>
                      <span className="admin-asist admin-asist-si">{c.confirmados}</span>
                      <span className="admin-asist admin-asist-no">{c.rechazados}</span>
                      <span className="admin-asist admin-asist-pend">{c.pendientes}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'usuarios' && (
        <div className="admin-section">
          <div className="admin-count">{filtrar(usuarios, ['nombre', 'email', 'rol']).length} usuarios</div>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr><th></th><th>Nombre</th><th>Email</th><th>Rol</th><th></th></tr>
              </thead>
              <tbody>
                {filtrar(usuarios, ['nombre', 'email', 'rol']).map(u => (
                  <tr key={u.id}>
                    <td>
                      {u.foto ? (
                        <img src={u.foto} alt="" className="admin-avatar" />
                      ) : (
                        <span className="admin-avatar-placeholder" style={{ background: avatarColor(u.nombre) }}>{u.nombre.charAt(0).toUpperCase()}</span>
                      )}
                    </td>
                    <td><strong>{u.nombre}</strong></td>
                    <td className="admin-email">{u.email}</td>
                    <td>
                      {u.email !== 'admin@clubplan.com' ? (
                        <span className={'admin-rol admin-rol-' + u.rol.toLowerCase() + ' admin-rol-clickable'} onClick={() => handleCambiarRol(u.id, u.rol)} title="Clic para cambiar rol">{u.rol}</span>
                      ) : (
                        <span className={'admin-rol admin-rol-' + u.rol.toLowerCase()}>{u.rol}</span>
                      )}
                    </td>
                    <td>
                      {u.email !== 'admin@clubplan.com' && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleEliminarUsuario(u.id, u.nombre)}>Eliminar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'equipos' && (
        <div className="admin-section">
          <div className="admin-count">{filtrar(equipos, ['nombre', 'deporte', 'entrenador']).length} equipos</div>
          <div className="admin-cards-grid">
            {filtrar(equipos, ['nombre', 'deporte', 'entrenador']).map(e => (
              <div key={e.id} className="admin-equipo-card" onClick={() => navigate('/equipo/' + e.id)}>
                <div className="admin-equipo-header" style={{ borderLeftColor: e.color || 'var(--primary)' }}>
                  <span className="admin-equipo-emoji">{DEPORTES_EMOJI[e.deporte] || '🏆'}</span>
                  <div>
                    <div className="admin-equipo-nombre">{e.nombre}</div>
                    <div className="admin-equipo-deporte">{e.deporte}</div>
                  </div>
                </div>
                <div className="admin-equipo-info">
                  <div>Entrenador: <strong>{e.entrenador}</strong></div>
                  <div>Jugadores: <strong>{e.numJugadores}</strong></div>
                  {e.codigoInvitacion && <div className="admin-equipo-codigo">Código: {e.codigoInvitacion}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'convocatorias' && (
        <div className="admin-section">
          <div className="admin-count">{filtrar(convocatorias, ['titulo', 'equipoNombre', 'lugar']).length} convocatorias</div>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr><th>Título</th><th>Equipo</th><th>Fecha</th><th>Lugar</th><th>Resultado</th><th>Asistencia</th></tr>
              </thead>
              <tbody>
                {filtrar(convocatorias, ['titulo', 'equipoNombre', 'lugar']).map(c => (
                  <tr key={c.id} className="admin-table-row-clickable" onClick={() => navigate('/convocatoria/' + c.id)}>
                    <td><strong>{c.titulo}</strong></td>
                    <td>{c.equipoNombre}</td>
                    <td>{formatFecha(c.fecha)}</td>
                    <td>{c.lugar || '-'}</td>
                    <td>{c.resultado || '-'}</td>
                    <td>
                      <span className="admin-asist admin-asist-si">{c.confirmados}</span>
                      <span className="admin-asist admin-asist-no">{c.rechazados}</span>
                      <span className="admin-asist admin-asist-pend">{c.pendientes}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'multas' && (
        <div className="admin-section">
          <div className="admin-count">{filtrar(multas, ['jugador', 'motivo', 'equipoNombre']).length} multas · Total: {multas.reduce((s, m) => s + m.cantidad, 0).toFixed(2)}€</div>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr><th>Jugador</th><th>Equipo</th><th>Motivo</th><th>Cantidad</th><th>Estado</th><th>Fecha</th></tr>
              </thead>
              <tbody>
                {filtrar(multas, ['jugador', 'motivo', 'equipoNombre']).map(m => (
                  <tr key={m.id}>
                    <td><strong>{m.jugador}</strong></td>
                    <td>{m.equipoNombre}</td>
                    <td>{m.motivo}</td>
                    <td className="admin-multa-cantidad">{m.cantidad.toFixed(2)}€</td>
                    <td><span className={'admin-multa-estado ' + (m.pagada ? 'admin-multa-pagada' : 'admin-multa-pendiente')}>{m.pagada ? 'Pagada' : 'Pendiente'}</span></td>
                    <td>{formatFecha(m.fecha)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Admin
