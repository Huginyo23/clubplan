import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getEquipo, addJugador, removeJugador, editarEquipo, getConvocatorias, crearConvocatoria, eliminarConvocatoria, getEstadisticas, getEstadisticasMensual, getMensajes, enviarMensaje, setCapitan, setResultado, getUser, avatarColor, getNotas, crearNota, eliminarNota, generarInvitacion, getInvitacion, getEncuestas, crearEncuesta, votarEncuesta, eliminarEncuesta, cerrarEncuesta, getMultas, crearMulta, pagarMulta, eliminarMulta } from '../api'
import LigaSection from '../components/LigaSection'
import Modal from '../components/Modal'
import DEPORTES from '../deportes'

function QRCode({ valor, size = 140 }) {
  const mods = []
  const data = valor.toUpperCase()
  const s = Math.max(5, Math.ceil(size / (data.length + 6)))
  const cols = data.length + 4
  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      const isBorder = r === 0 || r === cols - 1 || c === 0 || c === cols - 1
      const isCorner = (r < 3 && c < 3) || (r < 3 && c >= cols - 3) || (r >= cols - 3 && c < 3)
      const isData = r >= 2 && r < cols - 2 && c >= 2 && c < cols - 2
      let fill = false
      if (isCorner) fill = true
      else if (isBorder) fill = (r + c) % 2 === 0
      else if (isData) {
        const idx = (r - 2) * (cols - 4) + (c - 2)
        fill = idx < data.length ? data.charCodeAt(idx) % 2 === 0 : (r * c) % 3 === 0
      }
      if (fill) mods.push(<rect key={`${r}-${c}`} x={c * s} y={r * s} width={s} height={s} fill="var(--texto)" />)
    }
  }
  return (
    <svg width={cols * s} height={cols * s} viewBox={`0 0 ${cols * s} ${cols * s}`} style={{ borderRadius: 8, background: 'var(--fondo)', padding: 8 }}>
      {mods}
    </svg>
  )
}

function Equipo() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = getUser()
  const [equipo, setEquipo] = useState(null)
  const [convocatorias, setConvocatorias] = useState([])
  const [emailJugador, setEmailJugador] = useState('')
  const [formConv, setFormConv] = useState({ titulo: '', descripcion: '', fecha: '', lugar: '' })
  const [creando, setCreando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [editNombre, setEditNombre] = useState('')
  const [editDeporte, setEditDeporte] = useState('')
  const [editColor, setEditColor] = useState('#6C5CE7')
  const [editEscudo, setEditEscudo] = useState(null)
  const [stats, setStats] = useState(null)
  const [verStats, setVerStats] = useState(false)
  const [mensajes, setMensajes] = useState([])
  const [textoMsg, setTextoMsg] = useState('')
  const [verChat, setVerChat] = useState(false)
  const [modal, setModal] = useState({ visible: false, titulo: '', mensaje: '', tipo: 'danger', onConfirm: null, inputPlaceholder: '' })
  const [cargando, setCargando] = useState(true)
  const [aviso, setAviso] = useState('')
  const [datosMensual, setDatosMensual] = useState([])
  const [notasJugador, setNotasJugador] = useState(null)
  const [notasData, setNotasData] = useState([])
  const [textoNota, setTextoNota] = useState('')
  const [codigoInvitacion, setCodigoInvitacion] = useState('')
  const [verInvitacion, setVerInvitacion] = useState(false)
  const [encuestas, setEncuestas] = useState([])
  const [verEncuestas, setVerEncuestas] = useState(false)
  const [nuevaEncuesta, setNuevaEncuesta] = useState({ pregunta: '', opciones: ['', ''] })
  const [creandoEncuesta, setCreandoEncuesta] = useState(false)
  const [multas, setMultas] = useState([])
  const [verMultas, setVerMultas] = useState(false)
  const [nuevaMulta, setNuevaMulta] = useState({ jugadorId: '', motivo: '', cantidad: 1 })
  const [creandoMulta, setCreandoMulta] = useState(false)
  const chatRef = useRef(null)
  const chatPollRef = useRef(null)

  function mostrarAviso(texto) {
    setAviso(texto)
    setTimeout(() => setAviso(''), 3000)
  }

  useEffect(() => {
    if (verChat) {
      chatPollRef.current = setInterval(() => {
        getMensajes(id).then(data => {
          if (Array.isArray(data)) setMensajes(data)
        })
      }, 5000)
    }
    return () => clearInterval(chatPollRef.current)
  }, [verChat, id])

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight
    }
  }, [mensajes])

  useEffect(() => {
    Promise.all([
      getEquipo(id).then(setEquipo),
      getConvocatorias(id).then(setConvocatorias),
      getEstadisticas(id).then(setStats),
      getMensajes(id).then(setMensajes),
      getEstadisticasMensual(id).then(d => { if (Array.isArray(d)) setDatosMensual(d) }),
      getEncuestas(id).then(d => { if (Array.isArray(d)) setEncuestas(d) }),
      getMultas(id).then(d => { if (Array.isArray(d)) setMultas(d) }),
    ]).then(() => setCargando(false))
  }, [id])

  async function handleCapitan(jugadorId) {
    const nuevoId = equipo.capitanId === jugadorId ? null : jugadorId
    await setCapitan(id, nuevoId)
    getEquipo(id).then(setEquipo)
  }

  function handleResultado(e, convId) {
    e.stopPropagation()
    setModal({
      visible: true, titulo: 'Resultado', mensaje: 'Introduce el resultado del partido', tipo: 'prompt', inputPlaceholder: 'Ej: 3-1',
      onConfirm: async (valor) => {
        setModal(m => ({ ...m, visible: false }))
        if (!valor) return
        await setResultado(convId, valor)
        getConvocatorias(id).then(setConvocatorias)
      }
    })
  }

  async function handleEnviarMsg(e) {
    e.preventDefault()
    if (!textoMsg.trim()) return
    await enviarMensaje(id, textoMsg)
    setTextoMsg('')
    getMensajes(id).then(setMensajes)
    mostrarAviso('Mensaje enviado')
  }

  const esEntrenador = equipo?.entrenador?.id === user?.id
  const dep = DEPORTES[equipo?.deporte] || DEPORTES.futbol

  async function handleAddJugador(e) {
    e.preventDefault()
    const res = await addJugador(id, emailJugador)
    if (res?.error) { mostrarAviso(res.error); return }
    setEmailJugador('')
    getEquipo(id).then(setEquipo)
    mostrarAviso('Jugador añadido')
  }

  function handleRemoveJugador(jugadorId) {
    setModal({
      visible: true, titulo: 'Eliminar jugador', mensaje: '¿Eliminar este jugador del equipo?', tipo: 'danger',
      onConfirm: async () => {
        setModal(m => ({ ...m, visible: false }))
        await removeJugador(id, jugadorId)
        getEquipo(id).then(setEquipo)
      }
    })
  }

  function handleEscudo(e) {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 500000) { mostrarAviso('El escudo no puede superar 500 KB'); return }
    const reader = new FileReader()
    reader.onload = () => setEditEscudo(reader.result)
    reader.readAsDataURL(file)
  }

  async function handleEditar(e) {
    e.preventDefault()
    await editarEquipo(id, editNombre, editDeporte, editColor, editEscudo)
    setEditando(false)
    getEquipo(id).then(setEquipo)
    mostrarAviso('Equipo actualizado')
  }

  function abrirEditar() {
    setEditNombre(equipo.nombre)
    setEditDeporte(equipo.deporte || 'futbol')
    setEditColor(equipo.color || '#6C5CE7')
    setEditEscudo(equipo.escudo || null)
    setEditando(true)
  }

  async function handleCrearConv(e) {
    e.preventDefault()
    await crearConvocatoria(id, formConv)
    setFormConv({ titulo: '', descripcion: '', fecha: '', lugar: '' })
    setCreando(false)
    getConvocatorias(id).then(setConvocatorias)
    mostrarAviso('Convocatoria creada')
  }

  function handleEliminarConv(e, convId) {
    e.stopPropagation()
    setModal({
      visible: true, titulo: 'Eliminar convocatoria', mensaje: '¿Eliminar esta convocatoria?', tipo: 'danger',
      onConfirm: async () => {
        setModal(m => ({ ...m, visible: false }))
        await eliminarConvocatoria(convId)
        getConvocatorias(id).then(setConvocatorias)
      }
    })
  }

  function formatFecha(fecha) {
    const d = new Date(fecha)
    const dia = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
    const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    return { dia, hora }
  }

  async function exportarPDF() {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    const w = doc.internal.pageSize.getWidth()
    let y = 20
    doc.setFontSize(20)
    doc.setFont('helvetica', 'bold')
    doc.text(equipo.nombre, w / 2, y, { align: 'center' })
    y += 10
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(`${dep.nombre} · Entrenador: ${equipo.entrenador.nombre} · ${equipo.jugadores?.length || 0} jugadores`, w / 2, y, { align: 'center' })
    y += 14
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text('Jugadores', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    if (estadisticas) {
      const sorted = [...estadisticas.jugadores].sort((a, b) => b.porcentaje - a.porcentaje)
      sorted.forEach((j, i) => {
        doc.text(`${i + 1}. ${j.nombre} — ${j.confirmados}/${estadisticas.totalConvocatorias} (${j.porcentaje}%)`, 14, y)
        y += 6
        if (y > 270) { doc.addPage(); y = 20 }
      })
    } else {
      (equipo.jugadores || []).forEach((j, i) => {
        doc.text(`${i + 1}. ${j.nombre}`, 14, y)
        y += 6
        if (y > 270) { doc.addPage(); y = 20 }
      })
    }
    y += 8
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text('Convocatorias', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    convocatorias.forEach(c => {
      const f = formatFecha(c.fecha)
      doc.text(`${f.dia} ${f.hora} — ${c.titulo}${c.resultado ? ' (' + c.resultado + ')' : ''}`, 14, y)
      y += 6
      if (y > 270) { doc.addPage(); y = 20 }
    })
    y += 6
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Generado por ClubPlan — ${new Date().toLocaleDateString('es-ES')}`, w / 2, 285, { align: 'center' })
    doc.save(`${equipo.nombre.replace(/\s+/g, '_')}_informe.pdf`)
  }

  if (cargando) return (
    <div className="container">
      <div className="skeleton" style={{ height: '140px', borderRadius: 'var(--radio-lg)', marginBottom: '24px' }} />
      <div className="skeleton-card skeleton" style={{ height: '200px' }} />
      <div className="skeleton-card skeleton" style={{ height: '120px' }} />
    </div>
  )
  if (!equipo) return <div className="container"><div className="loading-state">Equipo no encontrado</div></div>

  return (
    <div className="container">
      <button onClick={() => navigate('/')} className="btn btn-outline btn-back">
        &larr; Volver
      </button>

      {aviso && <div className="aviso-toast">{aviso}</div>}

      <div className="equipo-hero" style={equipo.color ? { '--equipo-color': equipo.color, background: `linear-gradient(135deg, ${equipo.color}, ${equipo.color}dd)` } : undefined}>
        <div className="equipo-hero-emoji">{dep.emoji}</div>
        <div className="equipo-hero-layout">
          {equipo.escudo ? (
            <img src={equipo.escudo} alt="Escudo" className="equipo-hero-escudo" />
          ) : (
            <div className="equipo-hero-icon">{dep.emoji}</div>
          )}
          <div style={{ flex: 1 }}>
            <h2 className="equipo-hero-name">{equipo.nombre}</h2>
            <p className="equipo-hero-info">
              {dep.nombre} &middot; Entrenador: {equipo.entrenador.nombre} &middot; {equipo.jugadores?.length || 0} jugadores
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {esEntrenador && (
              <button onClick={abrirEditar} className="equipo-hero-edit-btn">Editar</button>
            )}
            <button onClick={exportarPDF} className="equipo-hero-edit-btn">Exportar PDF</button>
          </div>
        </div>

        {editando && (
          <form onSubmit={handleEditar} className="equipo-edit-form">
            <div className="equipo-edit-row">
              <div style={{ flex: 1 }}>
                <label className="equipo-edit-label">Nombre</label>
                <input value={editNombre} onChange={e => setEditNombre(e.target.value)} required className="equipo-edit-input" />
              </div>
              <div style={{ width: '180px' }}>
                <label className="equipo-edit-label">Deporte</label>
                <select value={editDeporte} onChange={e => setEditDeporte(e.target.value)} className="equipo-edit-input">
                  {Object.entries(DEPORTES).map(([key, d]) => (
                    <option key={key} value={key} style={{ color: '#1A1A2E' }}>{d.emoji} {d.nombre}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="equipo-edit-row">
              <div>
                <label className="equipo-edit-label">Color del equipo</label>
                <div className="color-picker-wrap">
                  <input type="color" value={editColor} onChange={e => setEditColor(e.target.value)} className="color-picker-input" />
                  <span className="color-picker-hex">{editColor}</span>
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <label className="equipo-edit-label">Escudo</label>
                <div className="escudo-upload-wrap">
                  {editEscudo && <img src={editEscudo} alt="Escudo" className="escudo-preview-mini" />}
                  <label className="btn btn-outline btn-sm escudo-upload-btn">
                    {editEscudo ? 'Cambiar' : 'Subir escudo'}
                    <input type="file" accept="image/*" onChange={handleEscudo} style={{ display: 'none' }} />
                  </label>
                  {editEscudo && <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditEscudo(null)}>Quitar</button>}
                </div>
              </div>
            </div>
            <div className="equipo-edit-actions">
              <button type="submit" className="equipo-edit-save">Guardar</button>
              <button type="button" onClick={() => setEditando(false)} className="equipo-edit-cancel">Cancelar</button>
            </div>
          </form>
        )}
      </div>

      {esEntrenador && (
        <div className="card section-card">
          <h3 className="section-title" style={{ marginBottom: '16px' }}>Jugadores</h3>
          {equipo.jugadores?.map((j, i) => (
            <div key={j.id} className="jugador-row stagger-item" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="jugador-info">
                <div className="jugador-avatar" style={{ background: avatarColor(j.nombre) }}>{j.nombre.charAt(0).toUpperCase()}</div>
                <div>
                  <div className="jugador-name">
                    {equipo.capitanId === j.id && <span title="Capitán" style={{ marginRight: '4px' }}>&#169;&#65039;</span>}
                    {j.nombre}
                    {equipo.capitanId === j.id && <span className="jugador-capitan">CAPITÁN</span>}
                  </div>
                  <div className="jugador-email">{j.email}</div>
                </div>
              </div>
              <div className="jugador-actions">
                {esEntrenador && (
                  <button onClick={() => {
                    if (notasJugador === j.id) { setNotasJugador(null); return }
                    setNotasJugador(j.id)
                    getNotas(id, j.id).then(d => { if (Array.isArray(d)) setNotasData(d) })
                  }} className="btn btn-outline btn-xs" title="Notas">
                    📝
                  </button>
                )}
                <button onClick={() => handleCapitan(j.id)} className="btn btn-outline btn-xs">
                  {equipo.capitanId === j.id ? 'Quitar C' : 'Capitán'}
                </button>
                <button onClick={() => handleRemoveJugador(j.id)} className="btn btn-danger btn-xs">
                  Quitar
                </button>
              </div>
              {notasJugador === j.id && (
                <div className="notas-panel">
                  {notasData.length === 0 && <p className="notas-empty">Sin notas para este jugador</p>}
                  {notasData.map(n => (
                    <div key={n.id} className="nota-item">
                      <div className="nota-texto">{n.texto}</div>
                      <div className="nota-meta">
                        <span>{new Date(n.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        <button className="nota-delete" onClick={() => eliminarNota(n.id).then(() => getNotas(id, j.id).then(d => { if (Array.isArray(d)) setNotasData(d) }))}>&times;</button>
                      </div>
                    </div>
                  ))}
                  <form className="notas-form" onSubmit={async e => {
                    e.preventDefault()
                    if (!textoNota.trim()) return
                    await crearNota(id, j.id, textoNota)
                    setTextoNota('')
                    getNotas(id, j.id).then(d => { if (Array.isArray(d)) setNotasData(d) })
                  }}>
                    <input value={textoNota} onChange={e => setTextoNota(e.target.value)} placeholder="Añadir nota..." className="inline-input" style={{ flex: 1 }} />
                    <button type="submit" className="btn btn-primary btn-xs">Guardar</button>
                  </form>
                </div>
              )}
            </div>
          ))}
          {(!equipo.jugadores || equipo.jugadores.length === 0) && (
            <p className="hero-info" style={{ marginBottom: '12px' }}>No hay jugadores todavía</p>
          )}
          <form onSubmit={handleAddJugador} className="inline-form" style={{ marginTop: '16px' }}>
            <input type="email" placeholder="Email del jugador" value={emailJugador} onChange={e => setEmailJugador(e.target.value)} required className="inline-input" />
            <button type="submit" className="btn btn-outline">Añadir</button>
          </form>
        </div>
      )}

      {esEntrenador && stats && stats.jugadores?.length > 0 && (
        <div className="card section-card">
          <div className="flex-between" style={{ marginBottom: 0 }}>
            <h3 className="section-title">Estadísticas de asistencia</h3>
            <button className="btn btn-outline btn-sm" onClick={() => setVerStats(!verStats)}>
              {verStats ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          {verStats && (
            <div style={{ marginTop: '16px' }}>
              <p className="hero-info" style={{ marginBottom: '12px' }}>{stats.totalConvocatorias} convocatorias en total</p>
              {stats.jugadores.map(j => (
                <div key={j.id} className="stats-row">
                  <div className="stats-player-name">{j.nombre}</div>
                  <div className="stats-bar">
                    {j.confirmados > 0 && <div style={{ width: (j.confirmados * 100 / stats.totalConvocatorias) + '%', background: 'var(--accent)', height: '100%' }} />}
                    {j.rechazados > 0 && <div style={{ width: (j.rechazados * 100 / stats.totalConvocatorias) + '%', background: 'var(--rojo)', height: '100%' }} />}
                    {j.pendientes > 0 && <div style={{ width: (j.pendientes * 100 / stats.totalConvocatorias) + '%', background: 'var(--amarillo)', height: '100%' }} />}
                  </div>
                  <div className="stats-percentage">{j.porcentaje}%</div>
                </div>
              ))}
              <div className="stats-legend">
                <span className="stats-legend-item"><span className="stats-legend-dot" style={{ background: 'var(--accent)' }}></span> Confirmado</span>
                <span className="stats-legend-item"><span className="stats-legend-dot" style={{ background: 'var(--rojo)' }}></span> No va</span>
                <span className="stats-legend-item"><span className="stats-legend-dot" style={{ background: 'var(--amarillo)' }}></span> Pendiente</span>
              </div>
            </div>
          )}
        </div>
      )}

      {datosMensual.length > 1 && (() => {
        const datos = datosMensual.slice(-12)
        const max = Math.max(...datos.map(d => d.porcentaje), 1)
        const W = 600, H = 200, PL = 40, PR = 10, PT = 10, PB = 40
        const cW = W - PL - PR, cH = H - PT - PB
        const step = cW / (datos.length - 1 || 1)
        const points = datos.map((d, i) => [PL + i * step, PT + cH - (d.porcentaje / max) * cH])
        const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ')
        const area = line + ` L${points[points.length - 1][0]},${PT + cH} L${points[0][0]},${PT + cH} Z`
        const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
        return (
          <div className="card section-card reveal-on-scroll" style={{ marginBottom: '20px' }}>
            <h3 className="section-title">Evolución de asistencia</h3>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
              {[0, 25, 50, 75, 100].map(v => {
                const y = PT + cH - (v / max) * cH
                return (
                  <g key={v}>
                    <line x1={PL} y1={y} x2={W - PR} y2={y} className="chart-grid" />
                    <text x={PL - 6} y={y + 4} className="chart-label-y">{v}%</text>
                  </g>
                )
              })}
              <path d={area} className="chart-area" />
              <path d={line} className="chart-line" />
              {points.map((p, i) => (
                <g key={i}>
                  <circle cx={p[0]} cy={p[1]} r="4" className="chart-dot" />
                  <text x={p[0]} y={PT + cH + 20} className="chart-label-x">{meses[parseInt(datos[i].mes.split('-')[1]) - 1]}</text>
                  <text x={p[0]} y={p[1] - 10} className="chart-value">{datos[i].porcentaje}%</text>
                </g>
              ))}
            </svg>
          </div>
        )
      })()}

      {stats && stats.jugadores?.length > 0 && stats.totalConvocatorias > 0 && (
        <div className="card section-card ranking-section reveal-on-scroll">
          <h3 className="section-title">Ranking de compromiso</h3>
          <div className="ranking-list">
            {[...stats.jugadores].sort((a, b) => b.porcentaje - a.porcentaje || b.confirmados - a.confirmados).map((j, i) => (
              <div key={j.id} className={`ranking-item${i < 3 ? ' ranking-top' : ''}`}>
                <span className="ranking-pos">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`}</span>
                <span className="ranking-name">{j.nombre}</span>
                <div className="ranking-bar-wrap">
                  <div className="ranking-bar" style={{ width: `${j.porcentaje}%` }} />
                </div>
                <span className="ranking-pct">{j.porcentaje}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(() => {
        const conResultado = convocatorias.filter(c => c.resultado)
        if (conResultado.length === 0) return null
        const partidos = [...conResultado].reverse().map(c => {
          const partes = c.resultado.split('-').map(Number)
          const local = partes[0] || 0
          const visitante = partes[1] || 0
          let res = 'empate'
          if (local > visitante) res = 'victoria'
          else if (local < visitante) res = 'derrota'
          return { ...c, local, visitante, res }
        })
        const victorias = partidos.filter(p => p.res === 'victoria').length
        const empates = partidos.filter(p => p.res === 'empate').length
        const derrotas = partidos.filter(p => p.res === 'derrota').length
        return (
          <div className="card section-card historial-section reveal-on-scroll">
            <h3 className="section-title">Historial de resultados</h3>
            <div className="historial-resumen">
              <div className="historial-stat historial-victoria">
                <span className="historial-stat-num">{victorias}</span>
                <span className="historial-stat-label">Victorias</span>
              </div>
              <div className="historial-stat historial-empate">
                <span className="historial-stat-num">{empates}</span>
                <span className="historial-stat-label">Empates</span>
              </div>
              <div className="historial-stat historial-derrota">
                <span className="historial-stat-num">{derrotas}</span>
                <span className="historial-stat-label">Derrotas</span>
              </div>
            </div>
            <div className="historial-timeline">
              {partidos.map((p, i) => (
                <div key={p.id || i} className={`historial-dot-wrap`} title={`${p.titulo}: ${p.resultado}`}>
                  <div className={`historial-dot historial-dot-${p.res}`} />
                  <span className="historial-score">{p.resultado}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })()}

      <div className="flex-between" style={{ marginBottom: '16px' }}>
        <h3 className="section-title">Convocatorias</h3>
        {esEntrenador && (
          <button className="btn btn-primary btn-sm" onClick={() => setCreando(!creando)}>
            {creando ? 'Cancelar' : '+ Nueva convocatoria'}
          </button>
        )}
      </div>

      {creando && (
        <form onSubmit={handleCrearConv} className="card crear-form">
          <div className="form-group">
            <label>Título</label>
            <input value={formConv.titulo} onChange={e => setFormConv({...formConv, titulo: e.target.value})} placeholder="Ej: Partido vs Alzira" required />
          </div>
          <div className="form-group">
            <label>Descripción</label>
            <textarea value={formConv.descripcion} onChange={e => setFormConv({...formConv, descripcion: e.target.value})} rows="3" placeholder="Detalles de la convocatoria" />
          </div>
          <div className="conv-form-grid">
            <div className="form-group">
              <label>Fecha y hora</label>
              <input type="datetime-local" value={formConv.fecha} onChange={e => setFormConv({...formConv, fecha: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Lugar</label>
              <input value={formConv.lugar} onChange={e => setFormConv({...formConv, lugar: e.target.value})} placeholder="Ej: Campo Municipal" />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Crear convocatoria</button>
        </form>
      )}

      {convocatorias.map((c, i) => {
        const f = formatFecha(c.fecha)
        return (
          <div key={c.id} className="card card-clickable stagger-item" onClick={() => navigate('/convocatoria/' + c.id)} style={{ position: 'relative', marginBottom: '8px', animationDelay: `${i * 50}ms` }}>
            <div className="conv-layout">
              <div className="conv-date-box">
                <div className="conv-date-day">{f.dia}</div>
                <div className="conv-date-time">{f.hora}</div>
              </div>
              <div className="conv-info">
                <h3 className="conv-title">{c.titulo}</h3>
                {c.lugar && (
                  <p className="conv-lugar">
                    <a href={'https://www.google.com/maps/search/' + encodeURIComponent(c.lugar)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                      &#128205; {c.lugar}
                    </a>
                  </p>
                )}
                {c.resultado && <span className="conv-resultado">{c.resultado}</span>}
                {c.total > 0 && (
                  <div className="conv-asistencia">
                    <span style={{ color: 'var(--accent)' }}>{c.confirmados} confirmados</span>
                    <span style={{ color: 'var(--amarillo)' }}>{c.pendientes} pendientes</span>
                    <span style={{ color: 'var(--rojo)' }}>{c.rechazados} no van</span>
                  </div>
                )}
              </div>
              <span className="conv-arrow">&#8250;</span>
            </div>
            {esEntrenador && (
              <div className="conv-actions">
                <button className="btn btn-outline btn-xs" onClick={e => handleResultado(e, c.id)}>
                  {c.resultado ? 'Editar resultado' : 'Resultado'}
                </button>
                <button className="btn btn-danger btn-xs" onClick={e => handleEliminarConv(e, c.id)}>
                  Eliminar
                </button>
              </div>
            )}
          </div>
        )
      })}
      {convocatorias.length === 0 && !creando && (
        <div className="empty-state">
          <div className="empty-icon">&#128197;</div>
          <p>No hay convocatorias todavía</p>
        </div>
      )}

      <LigaSection equipoId={id} esEntrenador={esEntrenador} />

      {esEntrenador && (
        <div className="card section-card" style={{ marginTop: '24px' }}>
          <div className="flex-between" style={{ marginBottom: 0 }}>
            <h3 className="section-title">🔗 Invitación por código</h3>
            <button className="btn btn-outline btn-sm" onClick={() => {
              setVerInvitacion(!verInvitacion)
              if (!verInvitacion && !codigoInvitacion) {
                getInvitacion(id).then(d => { if (d?.codigo) setCodigoInvitacion(d.codigo) })
              }
            }}>
              {verInvitacion ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          {verInvitacion && (
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              {codigoInvitacion ? (
                <div className="invitacion-panel">
                  <QRCode valor={codigoInvitacion} />
                  <div className="invitacion-codigo">{codigoInvitacion}</div>
                  <p className="invitacion-hint">Los jugadores pueden unirse con este código desde su Dashboard</p>
                  <button className="btn btn-outline btn-sm" onClick={() => {
                    navigator.clipboard.writeText(codigoInvitacion)
                    mostrarAviso('Código copiado')
                  }}>Copiar código</button>
                </div>
              ) : (
                <div>
                  <p className="invitacion-hint">Genera un código para que los jugadores se unan al equipo</p>
                  <button className="btn btn-primary btn-sm" onClick={async () => {
                    const res = await generarInvitacion(id)
                    if (res?.codigo) { setCodigoInvitacion(res.codigo); mostrarAviso('Código generado') }
                  }}>Generar código</button>
                </div>
              )}
              {codigoInvitacion && (
                <button className="btn btn-outline btn-sm" style={{ marginTop: '8px' }} onClick={async () => {
                  const res = await generarInvitacion(id)
                  if (res?.codigo) { setCodigoInvitacion(res.codigo); mostrarAviso('Nuevo código generado') }
                }}>Regenerar código</button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="card section-card" style={{ marginTop: '24px' }}>
        <div className="flex-between" style={{ marginBottom: 0 }}>
          <h3 className="section-title">📊 Encuestas</h3>
          <button className="btn btn-outline btn-sm" onClick={() => setVerEncuestas(!verEncuestas)}>
            {verEncuestas ? 'Ocultar' : 'Ver'} {encuestas.length > 0 && '(' + encuestas.length + ')'}
          </button>
        </div>
        {verEncuestas && (
          <div style={{ marginTop: '16px' }}>
            {esEntrenador && !creandoEncuesta && (
              <button className="btn btn-primary btn-sm" style={{ marginBottom: '12px' }} onClick={() => setCreandoEncuesta(true)}>+ Nueva encuesta</button>
            )}
            {creandoEncuesta && (
              <form className="encuesta-form" onSubmit={async e => {
                e.preventDefault()
                const opsFiltradas = nuevaEncuesta.opciones.filter(o => o.trim())
                if (opsFiltradas.length < 2) { mostrarAviso('Mínimo 2 opciones'); return }
                await crearEncuesta(id, nuevaEncuesta.pregunta, opsFiltradas.join('|'))
                setNuevaEncuesta({ pregunta: '', opciones: ['', ''] })
                setCreandoEncuesta(false)
                getEncuestas(id).then(d => { if (Array.isArray(d)) setEncuestas(d) })
                mostrarAviso('Encuesta creada')
              }}>
                <input value={nuevaEncuesta.pregunta} onChange={e => setNuevaEncuesta({ ...nuevaEncuesta, pregunta: e.target.value })} placeholder="¿Cuál es la pregunta?" required className="inline-input" />
                {nuevaEncuesta.opciones.map((op, i) => (
                  <div key={i} className="encuesta-opcion-row">
                    <input value={op} onChange={e => {
                      const ops = [...nuevaEncuesta.opciones]
                      ops[i] = e.target.value
                      setNuevaEncuesta({ ...nuevaEncuesta, opciones: ops })
                    }} placeholder={`Opción ${i + 1}`} className="inline-input" />
                    {nuevaEncuesta.opciones.length > 2 && (
                      <button type="button" className="btn btn-danger btn-xs" onClick={() => {
                        const ops = nuevaEncuesta.opciones.filter((_, j) => j !== i)
                        setNuevaEncuesta({ ...nuevaEncuesta, opciones: ops })
                      }}>&times;</button>
                    )}
                  </div>
                ))}
                {nuevaEncuesta.opciones.length < 6 && (
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => setNuevaEncuesta({ ...nuevaEncuesta, opciones: [...nuevaEncuesta.opciones, ''] })}>+ Opción</button>
                )}
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button type="submit" className="btn btn-primary btn-sm">Crear</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreandoEncuesta(false)}>Cancelar</button>
                </div>
              </form>
            )}
            {encuestas.length === 0 && !creandoEncuesta && <p className="notas-empty">No hay encuestas</p>}
            {encuestas.map(enc => {
              const ops = enc.opciones.split('|')
              const totalVotos = enc.totalVotos || 0
              return (
                <div key={enc.id} className="encuesta-card">
                  <div className="encuesta-header">
                    <span className="encuesta-pregunta">{enc.pregunta}</span>
                    {!enc.activa && <span className="encuesta-cerrada">Cerrada</span>}
                  </div>
                  <div className="encuesta-opciones">
                    {ops.map((op, i) => {
                      const votos = enc.votos?.[i] || 0
                      const pct = totalVotos > 0 ? Math.round(votos * 100 / totalVotos) : 0
                      return (
                        <div key={i} className="encuesta-opcion" onClick={async () => {
                          if (!enc.activa) return
                          await votarEncuesta(enc.id, i)
                          getEncuestas(id).then(d => { if (Array.isArray(d)) setEncuestas(d) })
                        }} style={{ cursor: enc.activa ? 'pointer' : 'default' }}>
                          <div className="encuesta-opcion-bar" style={{ width: pct + '%' }} />
                          <span className="encuesta-opcion-text">{op}</span>
                          <span className="encuesta-opcion-pct">{votos} ({pct}%)</span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="encuesta-footer">
                    <span className="encuesta-votos">{totalVotos} votos</span>
                    {esEntrenador && enc.activa && (
                      <button className="btn btn-outline btn-xs" onClick={async () => {
                        await cerrarEncuesta(enc.id)
                        getEncuestas(id).then(d => { if (Array.isArray(d)) setEncuestas(d) })
                      }}>Cerrar</button>
                    )}
                    {esEntrenador && (
                      <button className="btn btn-danger btn-xs" onClick={async () => {
                        await eliminarEncuesta(enc.id)
                        getEncuestas(id).then(d => { if (Array.isArray(d)) setEncuestas(d) })
                      }}>Eliminar</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="card section-card" style={{ marginTop: '24px' }}>
        <div className="flex-between" style={{ marginBottom: 0 }}>
          <h3 className="section-title">💰 Multas</h3>
          <button className="btn btn-outline btn-sm" onClick={() => setVerMultas(!verMultas)}>
            {verMultas ? 'Ocultar' : 'Ver'} {multas.length > 0 && '(' + multas.length + ')'}
          </button>
        </div>
        {verMultas && (
          <div style={{ marginTop: '16px' }}>
            {esEntrenador && !creandoMulta && (
              <button className="btn btn-primary btn-sm" style={{ marginBottom: '12px' }} onClick={() => setCreandoMulta(true)}>+ Nueva multa</button>
            )}
            {creandoMulta && equipo?.jugadores && (
              <form className="multa-form" onSubmit={async e => {
                e.preventDefault()
                await crearMulta(id, nuevaMulta.jugadorId, nuevaMulta.motivo, nuevaMulta.cantidad)
                setNuevaMulta({ jugadorId: '', motivo: '', cantidad: 1 })
                setCreandoMulta(false)
                getMultas(id).then(d => { if (Array.isArray(d)) setMultas(d) })
                mostrarAviso('Multa creada')
              }}>
                <select value={nuevaMulta.jugadorId} onChange={e => setNuevaMulta({ ...nuevaMulta, jugadorId: e.target.value })} required className="inline-input">
                  <option value="">Selecciona jugador</option>
                  {equipo.jugadores.map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)}
                </select>
                <input value={nuevaMulta.motivo} onChange={e => setNuevaMulta({ ...nuevaMulta, motivo: e.target.value })} placeholder="Motivo (ej: Llegar tarde)" required className="inline-input" />
                <div className="multa-cantidad-row">
                  <label>Cantidad (€):</label>
                  <input type="number" min="0.5" step="0.5" value={nuevaMulta.cantidad} onChange={e => setNuevaMulta({ ...nuevaMulta, cantidad: parseFloat(e.target.value) })} className="inline-input" style={{ width: '80px' }} />
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button type="submit" className="btn btn-primary btn-sm">Crear</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreandoMulta(false)}>Cancelar</button>
                </div>
              </form>
            )}
            {(() => {
              const deudores = {}
              multas.filter(m => !m.pagada).forEach(m => {
                if (!deudores[m.jugador.nombre]) deudores[m.jugador.nombre] = 0
                deudores[m.jugador.nombre] += m.cantidad
              })
              const ranking = Object.entries(deudores).sort((a, b) => b[1] - a[1])
              if (ranking.length === 0) return null
              return (
                <div className="multas-ranking">
                  <h4 className="multas-ranking-title">🏆 Ranking de deudores</h4>
                  {ranking.map(([nombre, total], i) => (
                    <div key={nombre} className="multas-ranking-item">
                      <span className="multas-ranking-pos">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`}</span>
                      <span className="multas-ranking-name">{nombre}</span>
                      <span className="multas-ranking-total">{total.toFixed(2)} €</span>
                    </div>
                  ))}
                </div>
              )
            })()}
            {multas.length === 0 && !creandoMulta && <p className="notas-empty">No hay multas</p>}
            {multas.map(m => (
              <div key={m.id} className={`multa-item${m.pagada ? ' multa-pagada' : ''}`}>
                <div className="multa-info">
                  <span className="multa-jugador">{m.jugador.nombre}</span>
                  <span className="multa-motivo">{m.motivo}</span>
                </div>
                <div className="multa-right">
                  <span className="multa-cantidad">{m.cantidad.toFixed(2)} €</span>
                  {m.pagada ? (
                    <span className="multa-estado-pagada">Pagada ✓</span>
                  ) : (
                    <button className="btn btn-outline btn-xs" onClick={async () => {
                      await pagarMulta(m.id)
                      getMultas(id).then(d => { if (Array.isArray(d)) setMultas(d) })
                      mostrarAviso('Multa marcada como pagada')
                    }}>Pagar</button>
                  )}
                  {esEntrenador && (
                    <button className="btn btn-danger btn-xs" onClick={async () => {
                      await eliminarMulta(m.id)
                      getMultas(id).then(d => { if (Array.isArray(d)) setMultas(d) })
                    }}>&times;</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card section-card" style={{ marginTop: '24px' }}>
        <div className="flex-between" style={{ marginBottom: 0 }}>
          <h3 className="section-title">&#128172; Chat del equipo</h3>
          <button className="btn btn-outline btn-sm" onClick={() => setVerChat(!verChat)}>
            {verChat ? 'Ocultar' : 'Abrir'} {mensajes.length > 0 && '(' + mensajes.length + ')'}
          </button>
        </div>
        {verChat && (
          <div style={{ marginTop: '16px' }}>
            <div className="chat-container" ref={chatRef}>
              {mensajes.length === 0 && (
                <p className="chat-empty">No hay mensajes todavía</p>
              )}
              {mensajes.map(m => {
                const esMio = m.usuario.id === user?.id
                return (
                  <div key={m.id} className={`chat-row${esMio ? ' chat-row-mine' : ''}`}>
                    <div className={esMio ? 'chat-bubble chat-bubble-mine' : 'chat-bubble chat-bubble-other'}>
                      {!esMio && <div className="chat-sender">{m.usuario.nombre}</div>}
                      <div className="chat-text">{m.texto}</div>
                      <div className="chat-time">
                        {new Date(m.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            <form onSubmit={handleEnviarMsg} className="inline-form">
              <input
                value={textoMsg}
                onChange={e => setTextoMsg(e.target.value)}
                placeholder="Escribe un mensaje..."
                required
                className="inline-input"
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary btn-sm">Enviar</button>
            </form>
          </div>
        )}
      </div>

      <Modal
        visible={modal.visible}
        titulo={modal.titulo}
        mensaje={modal.mensaje}
        tipo={modal.tipo}
        inputPlaceholder={modal.inputPlaceholder}
        onConfirm={modal.onConfirm}
        onCancel={() => setModal(m => ({ ...m, visible: false }))}
      />
    </div>
  )
}

export default Equipo
