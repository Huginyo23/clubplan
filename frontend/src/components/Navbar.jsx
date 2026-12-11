import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { getUser, removeToken, getPendientes, avatarColor } from '../api'

function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = getUser()
  const [dark, setDark] = useState(localStorage.getItem('tema') === 'dark')
  const [pendientes, setPendientes] = useState(0)
  const [listaPendientes, setListaPendientes] = useState([])
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [notifAbierto, setNotifAbierto] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const notifRef = useRef(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('tema', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    getPendientes().then(data => {
      if (data?.pendientes) setPendientes(data.pendientes)
      if (data?.lista) setListaPendientes(data.lista)
    })
  }, [location.pathname])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifAbierto(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function logout() {
    removeToken()
    localStorage.removeItem('usuario')
    window.location.href = '/login'
  }

  function navegar(ruta) {
    navigate(ruta)
    setMenuAbierto(false)
    setNotifAbierto(false)
  }

  function formatearFecha(fechaStr) {
    const fecha = new Date(fechaStr)
    const hoy = new Date()
    const manana = new Date(hoy)
    manana.setDate(manana.getDate() + 1)
    const dia = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    const hora = fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    if (fecha.toDateString() === hoy.toDateString()) return 'Hoy ' + hora
    if (fecha.toDateString() === manana.toDateString()) return 'Mañana ' + hora
    return dia + ' ' + hora
  }

  const isActive = (path) => location.pathname === path

  return (
    <>
      <nav className={'navbar' + (scrolled ? ' navbar-scrolled' : '')}>
        <h1 className="navbar-logo" onClick={() => navegar('/')}>ClubPlan</h1>
        <button className="navbar-menu-btn" onClick={() => setMenuAbierto(!menuAbierto)}>
          {menuAbierto ? '✕' : '☰'}
        </button>
        <div className={'navbar-right' + (menuAbierto ? ' open' : '')}>
          <div className="notif-wrapper" ref={notifRef}>
            <span className="notif-badge navbar-notif" onClick={() => setNotifAbierto(!notifAbierto)}>
              &#128276;
              {pendientes > 0 && <span className="badge-count">{pendientes}</span>}
            </span>
            {notifAbierto && (
              <div className="notif-dropdown">
                <div className="notif-dropdown-header">Notificaciones</div>
                {listaPendientes.length === 0 ? (
                  <div className="notif-dropdown-empty">Sin convocatorias pendientes</div>
                ) : (
                  listaPendientes.map(c => (
                    <div key={c.id} className="notif-dropdown-item" onClick={() => navegar('/convocatoria/' + c.id)}>
                      <div className="notif-dropdown-titulo">{c.titulo}</div>
                      <div className="notif-dropdown-meta">
                        <span>{c.equipoNombre}</span>
                        <span>{formatearFecha(c.fecha)}</span>
                      </div>
                      {c.lugar && <div className="notif-dropdown-lugar">📍 {c.lugar}</div>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          {user?.email === 'admin@clubplan.com' && (
            <span className="navbar-admin-link" onClick={() => navegar('/admin')}>⚙️ Admin</span>
          )}
          <button className="theme-toggle" onClick={() => setDark(!dark)}>
            {dark ? '☀️' : '🌙'}
          </button>
          <span className="navbar-user navbar-user-link" onClick={() => navegar('/perfil')}>
            {user?.foto ? (
              <img src={user.foto} alt="" className="navbar-avatar-img" />
            ) : (
              <span className="navbar-avatar-placeholder" style={{ background: avatarColor(user?.nombre || '') }}>
                {user?.nombre?.charAt(0).toUpperCase()}
              </span>
            )}
            <strong>{user?.nombre}</strong>
          </span>
          <button onClick={logout}>Cerrar sesión</button>
        </div>
      </nav>

      <div className="bottom-nav">
        <div className={'bottom-nav-item' + (isActive('/') ? ' bottom-nav-item-active' : '')} onClick={() => navegar('/')}>
          <span className="bottom-nav-icon">&#127968;</span>
          <span>Inicio</span>
        </div>
        <div className={'bottom-nav-item' + (isActive('/calendario') ? ' bottom-nav-item-active' : '')} onClick={() => navegar('/calendario')}>
          <span className="bottom-nav-icon">&#128197;</span>
          <span>Calendario</span>
        </div>
        <div className={'bottom-nav-item' + (location.pathname === '/perfil' ? ' bottom-nav-item-active' : '')} onClick={() => navegar('/perfil')}>
          <span className="bottom-nav-icon">&#128100;</span>
          <span>Perfil</span>
        </div>
        <div className="bottom-nav-item" onClick={() => setDark(!dark)}>
          <span className="bottom-nav-icon">{dark ? '☀️' : '🌙'}</span>
          <span>Tema</span>
        </div>
      </div>
    </>
  )
}

export default Navbar
