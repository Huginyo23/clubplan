import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTodasConvocatorias } from '../api'

function Calendario() {
  const navigate = useNavigate()
  const [convocatorias, setConvocatorias] = useState([])
  const [mes, setMes] = useState(new Date().getMonth())
  const [anio, setAnio] = useState(new Date().getFullYear())
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    getTodasConvocatorias().then(data => { setConvocatorias(data); setCargando(false) })
  }, [])

  const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

  const primerDia = new Date(anio, mes, 1)
  let inicioSemana = primerDia.getDay() - 1
  if (inicioSemana < 0) inicioSemana = 6
  const diasEnMes = new Date(anio, mes + 1, 0).getDate()

  function convsPorDia(dia) {
    return convocatorias.filter(c => {
      const d = new Date(c.fecha)
      return d.getDate() === dia && d.getMonth() === mes && d.getFullYear() === anio
    })
  }

  function mesAnterior() {
    if (mes === 0) { setMes(11); setAnio(anio - 1) }
    else setMes(mes - 1)
  }

  function mesSiguiente() {
    if (mes === 11) { setMes(0); setAnio(anio + 1) }
    else setMes(mes + 1)
  }

  const celdas = []
  for (let i = 0; i < inicioSemana; i++) celdas.push(null)
  for (let d = 1; d <= diasEnMes; d++) celdas.push(d)

  const hoy = new Date()
  const esHoy = (dia) => dia === hoy.getDate() && mes === hoy.getMonth() && anio === hoy.getFullYear()

  return (
    <div className="container">
      <button onClick={() => navigate('/')} className="btn btn-outline btn-back">
        &larr; Volver
      </button>

      <div className="page-header">
        <h2>Calendario</h2>
      </div>

      {cargando && (
        <div className="card">
          <div className="skeleton" style={{ height: '36px', width: '200px', margin: '0 auto 20px', borderRadius: '8px' }} />
          <div className="calendario-grid">
            {Array.from({ length: 35 }, (_, i) => (
              <div key={i} className="skeleton" style={{ height: '60px', borderRadius: '8px' }} />
            ))}
          </div>
        </div>
      )}

      {!cargando && <div className="card">
        <div className="calendario-nav">
          <button className="btn btn-outline btn-sm" onClick={mesAnterior}>&larr;</button>
          <h3 className="calendario-mes">{meses[mes]} {anio}</h3>
          <button className="btn btn-outline btn-sm" onClick={mesSiguiente}>&rarr;</button>
        </div>

        <div className="calendario-grid">
          {diasSemana.map(d => (
            <div key={d} className="calendario-dia-header">{d}</div>
          ))}
          {celdas.map((dia, i) => {
            if (!dia) return <div key={'e' + i} />
            const convs = convsPorDia(dia)
            return (
              <div key={dia} className={`calendario-celda${esHoy(dia) ? ' calendario-celda-hoy' : ''}`}>
                <div className={`calendario-dia-num${esHoy(dia) ? ' calendario-dia-num-hoy' : ''}`}>{dia}</div>
                {convs.map(c => (
                  <div key={c.id} className="calendario-evento" onClick={() => navigate('/convocatoria/' + c.id)}>
                    {c.titulo}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>}
    </div>
  )
}

export default Calendario
