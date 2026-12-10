import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getAsistencia, confirmarAsistencia, getConvocatoriaInfo, getUser, avatarColor } from '../api'

function ConvocatoriaDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = getUser()
  const [asistencias, setAsistencias] = useState([])
  const [info, setInfo] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [aviso, setAviso] = useState('')

  function mostrarAviso(msg) {
    setAviso(msg)
    setTimeout(() => setAviso(''), 2500)
  }

  useEffect(() => {
    Promise.all([getAsistencia(id), getConvocatoriaInfo(id)]).then(([asist, inf]) => {
      if (asist && !asist.error) setAsistencias(asist)
      if (inf && !inf.error) setInfo(inf)
      setCargando(false)
    })
  }, [id])

  async function handleConfirmar(estado) {
    const res = await confirmarAsistencia(id, estado)
    if (res?.error) { mostrarAviso(res.error); return }
    getAsistencia(id).then(setAsistencias)
    mostrarAviso(estado === 'CONFIRMADO' ? 'Asistencia confirmada' : 'Respuesta guardada')
  }

  async function exportarPDF() {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
    const fecha = info ? new Date(info.fecha).toLocaleString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
    const doc = new jsPDF()
    let y = 20
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text(info?.titulo || 'Convocatoria', 14, y)
    y += 8
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(107, 114, 128)
    const lineas = [info?.equipoNombre, fecha, info?.lugar].filter(Boolean)
    lineas.forEach(l => { doc.text(l, 14, y); y += 6 })
    doc.setTextColor(26, 26, 46)
    if (info?.descripcion) {
      y += 2
      const texto = doc.splitTextToSize(info.descripcion, 180)
      doc.text(texto, 14, y)
      y += texto.length * 6
    }
    y += 6
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.text('Jugadores convocados (' + asistencias.length + ')', 14, y)
    const filas = [
      ...confirmados.map(a => [a.jugador.nombre, 'Confirmado']),
      ...pendientesL.map(a => [a.jugador.nombre, 'Pendiente']),
      ...rechazados.map(a => [a.jugador.nombre, 'No va']),
    ]
    const colores = { Confirmado: [232, 250, 249], Pendiente: [254, 249, 231], 'No va': [255, 240, 240] }
    autoTable(doc, {
      startY: y + 4,
      head: [['Jugador', 'Estado']],
      body: filas,
      headStyles: { fillColor: [74, 64, 168] },
      didParseCell: d => {
        if (d.section === 'body') d.cell.styles.fillColor = colores[d.row.raw[1]]
      },
    })
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(107, 114, 128)
    doc.text('Generado con ClubPlan', 14, doc.lastAutoTable.finalY + 10)
    const nombre = (info?.titulo || 'convocatoria').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
    doc.save('convocatoria-' + nombre + '.pdf')
  }

  const miAsistencia = asistencias.find(a => a.jugador.id === user?.id)
  const confirmados = asistencias.filter(a => a.estado === 'CONFIRMADO')
  const rechazados = asistencias.filter(a => a.estado === 'RECHAZADO')
  const pendientesL = asistencias.filter(a => a.estado === 'PENDIENTE')

  if (cargando) return (
    <div className="container">
      <div className="skeleton" style={{ width: '100px', height: '36px', borderRadius: '10px', marginBottom: '16px' }} />
      <div className="skeleton" style={{ height: '60px', marginBottom: '20px' }} />
      <div className="stat-cards">
        {[1,2,3].map(i => <div key={i} className="stat-card skeleton" style={{ height: '70px' }} />)}
      </div>
    </div>
  )

  return (
    <div className="container">
      {aviso && <div className="aviso-toast">{aviso}</div>}
      <button onClick={() => navigate(-1)} className="btn btn-outline btn-back">
        &larr; Volver
      </button>

      <div className="flex-between">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h2>Asistencia</h2>
          <p>{asistencias.length} jugadores convocados</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={exportarPDF}>
          &#128196; Exportar PDF
        </button>
      </div>

      <div className="stat-cards">
        <div className="stat-card stagger-item">
          <div className="stat-number" style={{ color: 'var(--accent)' }}>{confirmados.length}</div>
          <p>Confirmados</p>
        </div>
        <div className="stat-card stagger-item">
          <div className="stat-number" style={{ color: 'var(--rojo)' }}>{rechazados.length}</div>
          <p>No van</p>
        </div>
        <div className="stat-card stagger-item">
          <div className="stat-number" style={{ color: 'var(--amarillo)' }}>{pendientesL.length}</div>
          <p>Pendientes</p>
        </div>
      </div>

      {miAsistencia && (
        <div className="card section-card">
          <h3 className="conv-detalle-respuesta">Tu respuesta</h3>
          <p className="conv-detalle-estado">
            Estado actual: <span className={'badge badge-' + miAsistencia.estado.toLowerCase()}>{miAsistencia.estado}</span>
          </p>
          <div className="conv-detalle-botones">
            <button className="btn btn-accent" onClick={() => handleConfirmar('CONFIRMADO')}>Confirmar asistencia</button>
            <button className="btn btn-danger" onClick={() => handleConfirmar('RECHAZADO')}>No puedo ir</button>
          </div>
        </div>
      )}

      {confirmados.length > 0 && (
        <div className="asist-grupo">
          <h3 className="asist-grupo-titulo" style={{ color: 'var(--accent)' }}>Confirmados ({confirmados.length})</h3>
          {confirmados.map((a, i) => (
            <div key={a.id} className="card stagger-item asist-card" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="jugador-row">
                <div className="jugador-info">
                  <div className="jugador-avatar" style={{ background: avatarColor(a.jugador.nombre) }}>{a.jugador.nombre.charAt(0).toUpperCase()}</div>
                  <span className="asist-nombre">{a.jugador.nombre}</span>
                </div>
                <span className="badge badge-confirmado">CONFIRMADO</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {pendientesL.length > 0 && (
        <div className="asist-grupo">
          <h3 className="asist-grupo-titulo" style={{ color: 'var(--amarillo)' }}>Pendientes ({pendientesL.length})</h3>
          {pendientesL.map((a, i) => (
            <div key={a.id} className="card stagger-item asist-card" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="jugador-row">
                <div className="jugador-info">
                  <div className="jugador-avatar" style={{ background: avatarColor(a.jugador.nombre) }}>{a.jugador.nombre.charAt(0).toUpperCase()}</div>
                  <span className="asist-nombre">{a.jugador.nombre}</span>
                </div>
                <span className="badge badge-pendiente">PENDIENTE</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {rechazados.length > 0 && (
        <div className="asist-grupo">
          <h3 className="asist-grupo-titulo" style={{ color: 'var(--rojo)' }}>No van ({rechazados.length})</h3>
          {rechazados.map((a, i) => (
            <div key={a.id} className="card stagger-item asist-card" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="jugador-row">
                <div className="jugador-info">
                  <div className="jugador-avatar" style={{ background: avatarColor(a.jugador.nombre) }}>{a.jugador.nombre.charAt(0).toUpperCase()}</div>
                  <span className="asist-nombre">{a.jugador.nombre}</span>
                </div>
                <span className="badge badge-rechazado">RECHAZADO</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {asistencias.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">&#128100;</div>
          <p>No hay jugadores convocados</p>
        </div>
      )}
    </div>
  )
}

export default ConvocatoriaDetalle
