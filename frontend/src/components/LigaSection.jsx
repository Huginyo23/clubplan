import { useState, useEffect } from 'react'
import { getLigas, crearLiga, eliminarLiga, getPartidos, addPartido, eliminarPartido, getLigaStats, getClasificacion, addClasificacion, eliminarClasificacion, sincronizarLiga } from '../api'
import Modal from './Modal'

function LigaSection({ equipoId, esEntrenador }) {
  const [ligas, setLigas] = useState([])
  const [ligaActiva, setLigaActiva] = useState(null)
  const [partidos, setPartidos] = useState([])
  const [stats, setStats] = useState(null)
  const [clasificacion, setClasificacion] = useState([])
  const [tab, setTab] = useState('clasificacion')
  const [creandoLiga, setCreandoLiga] = useState(false)
  const [formLiga, setFormLiga] = useState({ nombre: '', temporada: '', grupo: '', isquadTorneoId: '' })
  const [sincronizando, setSincronizando] = useState(false)
  const [creandoPartido, setCreandoPartido] = useState(false)
  const [formPartido, setFormPartido] = useState({ jornada: '', rival: '', golesPropio: '', golesRival: '', fecha: '', esLocal: true })
  const [creandoEquipo, setCreandoEquipo] = useState(false)
  const [formEquipo, setFormEquipo] = useState({ nombre: '', posicion: '', pj: '0', pg: '0', pe: '0', pp: '0', gf: '0', gc: '0', pts: '0', esPropio: false })
  const [verLiga, setVerLiga] = useState(false)
  const [modal, setModal] = useState({ visible: false, titulo: '', mensaje: '', onConfirm: null })

  useEffect(() => {
    getLigas(equipoId).then(data => {
      setLigas(data)
      if (data.length > 0) setLigaActiva(data[0])
    })
  }, [equipoId])

  useEffect(() => {
    if (!ligaActiva) return
    getPartidos(ligaActiva.id).then(setPartidos)
    getLigaStats(ligaActiva.id).then(setStats)
    getClasificacion(ligaActiva.id).then(data => setClasificacion(data.filas || []))
  }, [ligaActiva])

  function recargar() {
    getPartidos(ligaActiva.id).then(setPartidos)
    getLigaStats(ligaActiva.id).then(setStats)
    getClasificacion(ligaActiva.id).then(data => setClasificacion(data.filas || []))
  }

  async function handleCrearLiga(e) {
    e.preventDefault()
    await crearLiga(equipoId, formLiga.nombre, formLiga.temporada, formLiga.grupo, formLiga.isquadTorneoId)
    setFormLiga({ nombre: '', temporada: '', grupo: '', isquadTorneoId: '' })
    setCreandoLiga(false)
    const data = await getLigas(equipoId)
    setLigas(data)
    if (data.length > 0) setLigaActiva(data[data.length - 1])
  }

  function handleEliminarLiga() {
    setModal({
      visible: true, titulo: 'Eliminar liga', mensaje: '¿Eliminar esta liga y todos sus datos?', tipo: 'danger',
      onConfirm: async () => {
        setModal(m => ({ ...m, visible: false }))
        await eliminarLiga(ligaActiva.id)
        const data = await getLigas(equipoId)
        setLigas(data)
        setLigaActiva(data.length > 0 ? data[0] : null)
        setPartidos([])
        setStats(null)
        setClasificacion([])
      }
    })
  }

  async function handleAddPartido(e) {
    e.preventDefault()
    await addPartido(ligaActiva.id, {
      jornada: parseInt(formPartido.jornada),
      rival: formPartido.rival,
      golesPropio: parseInt(formPartido.golesPropio),
      golesRival: parseInt(formPartido.golesRival),
      fecha: formPartido.fecha || null,
      esLocal: formPartido.esLocal
    })
    setFormPartido({ jornada: '', rival: '', golesPropio: '', golesRival: '', fecha: '', esLocal: true })
    setCreandoPartido(false)
    recargar()
  }

  function handleEliminarPartido(pid) {
    setModal({
      visible: true, titulo: 'Eliminar partido', mensaje: '¿Eliminar este partido?', tipo: 'danger',
      onConfirm: async () => {
        setModal(m => ({ ...m, visible: false }))
        await eliminarPartido(pid)
        recargar()
      }
    })
  }

  async function handleAddEquipo(e) {
    e.preventDefault()
    await addClasificacion(ligaActiva.id, {
      nombre: formEquipo.nombre,
      posicion: parseInt(formEquipo.posicion),
      pj: parseInt(formEquipo.pj),
      pg: parseInt(formEquipo.pg),
      pe: parseInt(formEquipo.pe),
      pp: parseInt(formEquipo.pp),
      gf: parseInt(formEquipo.gf),
      gc: parseInt(formEquipo.gc),
      pts: parseInt(formEquipo.pts),
      esPropio: formEquipo.esPropio
    })
    setFormEquipo({ nombre: '', posicion: '', pj: '0', pg: '0', pe: '0', pp: '0', gf: '0', gc: '0', pts: '0', esPropio: false })
    setCreandoEquipo(false)
    recargar()
  }

  function handleEliminarEquipo(cid) {
    setModal({
      visible: true, titulo: 'Eliminar equipo', mensaje: '¿Quitar este equipo de la clasificación?', tipo: 'danger',
      onConfirm: async () => {
        setModal(m => ({ ...m, visible: false }))
        await eliminarClasificacion(cid)
        recargar()
      }
    })
  }

  async function handleSincronizar() {
    setSincronizando(true)
    await sincronizarLiga(ligaActiva.id)
    recargar()
    setSincronizando(false)
  }

  function getResultado(p) {
    if (p.golesPropio > p.golesRival) return 'V'
    if (p.golesPropio < p.golesRival) return 'D'
    return 'E'
  }

  function getResultadoColor(r) {
    if (r === 'V') return 'var(--accent)'
    if (r === 'D') return 'var(--rojo)'
    return 'var(--amarillo)'
  }

  const ultimos5 = partidos.slice(-5).map(getResultado)

  return (
    <div className="card section-card" style={{ marginTop: '24px' }}>
      <div className="flex-between" style={{ marginBottom: 0 }}>
        <h3 className="section-title">&#127942; Liga</h3>
        <button className="btn btn-outline btn-sm" onClick={() => setVerLiga(!verLiga)}>
          {verLiga ? 'Ocultar' : 'Ver'}
        </button>
      </div>

      {verLiga && (
        <div style={{ marginTop: '16px' }}>
          {ligas.length > 1 && (
            <div className="liga-tabs">
              {ligas.map(l => (
                <button key={l.id} onClick={() => setLigaActiva(l)}
                  className={ligaActiva?.id === l.id ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}>
                  {l.nombre}
                </button>
              ))}
            </div>
          )}

          {ligaActiva && (
            <>
              <div className="liga-header">
                <div className="liga-header-inner">
                  <div>
                    <div className="liga-header-name">{ligaActiva.nombre}</div>
                    <div className="liga-header-meta">
                      {ligaActiva.temporada && <span>{ligaActiva.temporada}</span>}
                      {ligaActiva.grupo && <span> &middot; {ligaActiva.grupo}</span>}
                    </div>
                  </div>
                  {esEntrenador && (
                    <button onClick={handleEliminarLiga} className="btn btn-danger btn-xs">
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              <div className="liga-tab-bar">
                {['clasificacion', 'partidos'].map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`liga-tab-btn ${tab === t ? 'liga-tab-btn-active' : 'liga-tab-btn-inactive'}`}>
                    {t === 'clasificacion' ? 'Clasificación' : 'Partidos'}
                  </button>
                ))}
              </div>

              {tab === 'clasificacion' && (
                <>
                  {ligaActiva.isquadTorneoId && esEntrenador && (
                    <div className="liga-sync-row">
                      <button onClick={handleSincronizar} disabled={sincronizando} className="btn btn-outline btn-sm">
                        {sincronizando ? 'Sincronizando...' : 'Actualizar desde iSquad'}
                      </button>
                    </div>
                  )}
                  {clasificacion.length > 0 ? (
                    <div className="liga-table-wrap">
                      <table className="liga-table">
                        <thead>
                          <tr>
                            <th style={{ width: '30px' }}>#</th>
                            <th style={{ textAlign: 'left' }}>Equipo</th>
                            <th>PJ</th>
                            <th>PG</th>
                            <th>PE</th>
                            <th>PP</th>
                            <th>GF</th>
                            <th>GC</th>
                            <th>DIF</th>
                            <th>PTS</th>
                            {esEntrenador && <th></th>}
                          </tr>
                        </thead>
                        <tbody>
                          {clasificacion.map(c => {
                            const dif = c.gf - c.gc
                            return (
                              <tr key={c.id} style={{ background: c.esPropio ? 'rgba(99, 102, 241, 0.1)' : 'transparent' }}>
                                <td className="col-pos">{c.posicion}</td>
                                <td className="col-name" style={{ fontWeight: c.esPropio ? '800' : '600' }}>
                                  {c.esPropio && <span className="liga-propio-dot">&#9679;</span>}
                                  {c.nombre}
                                </td>
                                <td>{c.pj}</td>
                                <td>{c.pg}</td>
                                <td>{c.pe}</td>
                                <td>{c.pp}</td>
                                <td>{c.gf}</td>
                                <td>{c.gc}</td>
                                <td style={{ fontWeight: '700', color: dif > 0 ? 'var(--accent)' : dif < 0 ? 'var(--rojo)' : 'var(--texto-suave)' }}>
                                  {dif > 0 ? '+' : ''}{dif}
                                </td>
                                <td className="col-pts">{c.pts}</td>
                                {esEntrenador && (
                                  <td>
                                    <button onClick={() => handleEliminarEquipo(c.id)} className="liga-delete-cell">&#10005;</button>
                                  </td>
                                )}
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="liga-empty">No hay equipos en la clasificación</p>
                  )}

                  {ultimos5.length > 0 && (
                    <div className="liga-ultimos">
                      <span className="liga-ultimos-label">Tus últimos 5:</span>
                      <div className="liga-ultimos-dots">
                        {ultimos5.map((r, i) => (
                          <div key={i} className="liga-resultado-dot" style={{ background: getResultadoColor(r) }}>
                            {r}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {esEntrenador && (
                    <>
                      {!creandoEquipo ? (
                        <button onClick={() => { setCreandoEquipo(true); setFormEquipo({ ...formEquipo, posicion: String(clasificacion.length + 1) }) }} className="btn btn-outline liga-btn-full">
                          + Añadir equipo a clasificación
                        </button>
                      ) : (
                        <form onSubmit={handleAddEquipo} className="liga-form">
                          <div className="liga-form-grid-pos">
                            <div>
                              <label>Pos</label>
                              <input type="number" value={formEquipo.posicion} onChange={e => setFormEquipo({...formEquipo, posicion: e.target.value})} required />
                            </div>
                            <div>
                              <label>Nombre del equipo</label>
                              <input type="text" value={formEquipo.nombre} onChange={e => setFormEquipo({...formEquipo, nombre: e.target.value})} placeholder="Ej: BM Algemesí" required />
                            </div>
                          </div>
                          <div className="liga-form-grid-4">
                            {['pj', 'pg', 'pe', 'pp'].map(f => (
                              <div key={f}>
                                <label className="liga-form-label-xs">{f}</label>
                                <input type="number" min="0" value={formEquipo[f]} onChange={e => setFormEquipo({...formEquipo, [f]: e.target.value})} required className="input-center" />
                              </div>
                            ))}
                          </div>
                          <div className="liga-form-grid-3" style={{ marginBottom: '8px' }}>
                            {['gf', 'gc', 'pts'].map(f => (
                              <div key={f}>
                                <label className="liga-form-label-xs">{f}</label>
                                <input type="number" min="0" value={formEquipo[f]} onChange={e => setFormEquipo({...formEquipo, [f]: e.target.value})} required className="input-center" />
                              </div>
                            ))}
                          </div>
                          <div className="liga-form-check">
                            <label>
                              <input type="checkbox" checked={formEquipo.esPropio} onChange={e => setFormEquipo({...formEquipo, esPropio: e.target.checked})} />
                              Es mi equipo
                            </label>
                          </div>
                          <div className="liga-form-actions">
                            <button type="submit" className="btn btn-primary btn-sm">Añadir</button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreandoEquipo(false)}>Cancelar</button>
                          </div>
                        </form>
                      )}
                    </>
                  )}
                </>
              )}

              {tab === 'partidos' && (
                <>
                  {stats && stats.pj > 0 && (
                    <div className="liga-stats-grid">
                      {[
                        { label: 'PJ', value: stats.pj },
                        { label: 'PG', value: stats.pg },
                        { label: 'PE', value: stats.pe },
                        { label: 'PP', value: stats.pp },
                        { label: 'GF', value: stats.gf },
                        { label: 'GC', value: stats.gc },
                        { label: 'DIF', value: (stats.dif >= 0 ? '+' : '') + stats.dif },
                        { label: 'PTS', value: stats.pts, highlight: true },
                      ].map(s => (
                        <div key={s.label} className={`liga-stat-box${s.highlight ? ' liga-stat-box-highlight' : ''}`}>
                          <div className="liga-stat-label">{s.label}</div>
                          <div className="liga-stat-value">{s.value}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="liga-resultados-header">
                    <span className="liga-resultados-title">Resultados</span>
                    {esEntrenador && (
                      <button onClick={() => setCreandoPartido(!creandoPartido)} className="btn btn-outline btn-sm">
                        {creandoPartido ? 'Cancelar' : '+ Partido'}
                      </button>
                    )}
                  </div>

                  {creandoPartido && (
                    <form onSubmit={handleAddPartido} className="liga-form" style={{ marginBottom: '12px' }}>
                      <div className="liga-form-grid-jornada">
                        <div>
                          <label>Jornada</label>
                          <input type="number" value={formPartido.jornada} onChange={e => setFormPartido({...formPartido, jornada: e.target.value})} required />
                        </div>
                        <div>
                          <label>Rival</label>
                          <input type="text" value={formPartido.rival} onChange={e => setFormPartido({...formPartido, rival: e.target.value})} placeholder="Nombre del rival" required />
                        </div>
                      </div>
                      <div className="liga-form-grid-3">
                        <div>
                          <label>Goles propios</label>
                          <input type="number" min="0" value={formPartido.golesPropio} onChange={e => setFormPartido({...formPartido, golesPropio: e.target.value})} required />
                        </div>
                        <div>
                          <label>Goles rival</label>
                          <input type="number" min="0" value={formPartido.golesRival} onChange={e => setFormPartido({...formPartido, golesRival: e.target.value})} required />
                        </div>
                        <div>
                          <label>Fecha</label>
                          <input type="datetime-local" value={formPartido.fecha} onChange={e => setFormPartido({...formPartido, fecha: e.target.value})} />
                        </div>
                      </div>
                      <div className="liga-form-check">
                        <label>
                          <input type="checkbox" checked={formPartido.esLocal} onChange={e => setFormPartido({...formPartido, esLocal: e.target.checked})} />
                          Jugamos en casa
                        </label>
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm">Añadir partido</button>
                    </form>
                  )}

                  {partidos.map(p => {
                    const r = getResultado(p)
                    return (
                      <div key={p.id} className="liga-partido-row">
                        <div className="liga-partido-jornada">J{p.jornada}</div>
                        <div className="liga-resultado-dot" style={{ background: getResultadoColor(r), flexShrink: 0 }}>
                          {r}
                        </div>
                        <div className="liga-partido-info">
                          <div className="liga-partido-rival">
                            {p.esLocal ? 'vs ' : '@ '}{p.rival}
                          </div>
                          {p.fecha && (
                            <div className="liga-partido-fecha">
                              {new Date(p.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                            </div>
                          )}
                        </div>
                        <div className="liga-partido-score">
                          {p.golesPropio} - {p.golesRival}
                        </div>
                        {esEntrenador && (
                          <button onClick={() => handleEliminarPartido(p.id)} className="liga-delete-cell" style={{ flexShrink: 0 }}>
                            &#10005;
                          </button>
                        )}
                      </div>
                    )
                  })}
                  {partidos.length === 0 && (
                    <p className="liga-empty">No hay partidos registrados</p>
                  )}
                </>
              )}
            </>
          )}

          {!ligaActiva && !creandoLiga && (
            <p className="liga-empty">No hay ligas configuradas</p>
          )}

          {esEntrenador && (
            <div className="liga-crear-section">
              {!creandoLiga ? (
                <button onClick={() => setCreandoLiga(true)} className="btn btn-outline liga-btn-full">
                  + Nueva liga
                </button>
              ) : (
                <form onSubmit={handleCrearLiga} className="liga-form">
                  <div className="liga-form-grid-2">
                    <div>
                      <label>Nombre</label>
                      <input type="text" value={formLiga.nombre} onChange={e => setFormLiga({...formLiga, nombre: e.target.value})} placeholder="Ej: Primera Autonómica" required />
                    </div>
                    <div>
                      <label>Temporada</label>
                      <input type="text" value={formLiga.temporada} onChange={e => setFormLiga({...formLiga, temporada: e.target.value})} placeholder="Ej: 2026/2027" />
                    </div>
                  </div>
                  <div className="liga-form-grid-2" style={{ marginBottom: '10px' }}>
                    <div>
                      <label>Grupo</label>
                      <input type="text" value={formLiga.grupo} onChange={e => setFormLiga({...formLiga, grupo: e.target.value})} placeholder="Ej: Sur" />
                    </div>
                    <div>
                      <label>ID Torneo iSquad</label>
                      <input type="text" value={formLiga.isquadTorneoId} onChange={e => setFormLiga({...formLiga, isquadTorneoId: e.target.value})} placeholder="Ej: 1040217" />
                    </div>
                  </div>
                  <div className="liga-form-actions">
                    <button type="submit" className="btn btn-primary btn-sm">Crear liga</button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setCreandoLiga(false)}>Cancelar</button>
                  </div>
                </form>
              )}
            </div>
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

export default LigaSection
