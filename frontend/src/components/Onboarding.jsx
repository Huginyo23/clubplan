import { useState, useEffect } from 'react'

const PASOS = [
  {
    titulo: 'Bienvenido a ClubPlan',
    texto: 'Tu herramienta para gestionar equipos deportivos. Vamos a hacer un tour rápido.',
    emoji: '👋'
  },
  {
    titulo: 'Tus equipos',
    texto: 'Aquí verás todos tus equipos. Si eres entrenador, puedes crear nuevos equipos y gestionar jugadores.',
    emoji: '⚽'
  },
  {
    titulo: 'Convocatorias',
    texto: 'Crea convocatorias para partidos o entrenamientos. Tus jugadores podrán confirmar o rechazar su asistencia.',
    emoji: '📋'
  },
  {
    titulo: 'Calendario',
    texto: 'Consulta todas las convocatorias en vista de calendario para tener una visión global.',
    emoji: '📅'
  },
  {
    titulo: 'Tu perfil',
    texto: 'Personaliza tu foto, consulta tus estadísticas y desbloquea badges de compromiso.',
    emoji: '🏆'
  },
  {
    titulo: '¡Listo!',
    texto: 'Ya conoces lo básico. Explora la app y lleva tu equipo al siguiente nivel.',
    emoji: '🚀'
  }
]

function Onboarding({ onFinish }) {
  const [paso, setPaso] = useState(0)
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  function siguiente() {
    if (paso < PASOS.length - 1) {
      setSaliendo(true)
      setTimeout(() => {
        setPaso(p => p + 1)
        setSaliendo(false)
      }, 250)
    } else {
      onFinish()
    }
  }

  function saltar() {
    onFinish()
  }

  const actual = PASOS[paso]

  return (
    <div className="onboarding-overlay">
      <div className={'onboarding-card' + (saliendo ? ' onboarding-exit' : '')}>
        <div className="onboarding-emoji">{actual.emoji}</div>
        <h2 className="onboarding-titulo">{actual.titulo}</h2>
        <p className="onboarding-texto">{actual.texto}</p>
        <div className="onboarding-dots">
          {PASOS.map((_, i) => (
            <div key={i} className={'onboarding-dot' + (i === paso ? ' onboarding-dot-active' : '')} />
          ))}
        </div>
        <div className="onboarding-actions">
          {paso < PASOS.length - 1 && (
            <button className="btn btn-ghost" onClick={saltar}>Saltar</button>
          )}
          <button className="btn btn-primary" onClick={siguiente}>
            {paso === PASOS.length - 1 ? 'Empezar' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Onboarding
