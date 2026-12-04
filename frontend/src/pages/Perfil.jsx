import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPerfil, editarPerfil, getUser, setUser, avatarColor } from '../api'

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

  useEffect(() => {
    getPerfil().then(data => {
      setNombre(data.nombre)
      setEmail(data.email)
      setRol(data.rol)
      setFoto(data.foto || null)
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

      {!cargando && <div className="hero-banner hero-banner-center">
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

      {!cargando && <div className="card">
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
