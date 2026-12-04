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

  function exportarPDF() {
    const fecha = info ? new Date(info.fecha).toLocaleString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Convocatoria - ${info?.titulo || ''}</title>
<style>body{font-family:Arial,sans-serif;padding:40px;color:#1a1a2e}h1{font-size:1.5rem;margin-bottom:4px}
.info{color:#6b7280;margin-bottom:20px;font-size:0.9rem}table{width:100%;border-collapse:collapse;margin-top:16px}
th,td{border:1px solid #e5e7eb;padding:10px 14px;text-align:left;font-size:0.9rem}th{background:#f8f9fe;font-weight:700}
.conf{color:#065f46;background:#e8faf9}.rech{color:#991b1b;background:#fff0f0}.pend{color:#92400e;background:#fef9e7}
h2{font-size:1.1rem;margin-top:24px;margin-bottom:8px}</style></head><body>
<h1>${info?.titulo || 'Convocatoria'}</h1>
<div class="info"><strong>${info?.equipoNombre || ''}</strong><br>${fecha}<br>${info?.lugar || ''}</div>
${info?.descripcion ? '<p>' + info.descripcion + '</p>' : ''}
<h2>Jugadores convocados (${asistencias.length})</h2>
<table><tr><th>Jugador</th><th>Estado</th></tr>
${confirmados.map(a => '<tr class="conf"><td>' + a.jugador.nombre + '</td><td>Confirmado</td></tr>').join('')}
${pendientesL.map(a => '<tr class="pend"><td>' + a.jugador.nombre + '</td><td>Pendiente</td></tr>').join('')}
${rechazados.map(a => '<tr class="rech"><td>' + a.jugador.nombre + '</td><td>No va</td></tr>').join('')}
</table><p style="margin-top:24px;font-size:0.8rem;color:#6b7280">Generado con ClubPlan</p></body></html>`
    const w = window.open('', '_blank')
    w.document.write(html)
    w.document.close()
    w.print()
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
