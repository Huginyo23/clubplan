import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { getUser } from './api'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Equipo from './pages/Equipo'
import ConvocatoriaDetalle from './pages/ConvocatoriaDetalle'
import Perfil from './pages/Perfil'
import Calendario from './pages/Calendario'
import Admin from './pages/Admin'

function PrivateRoute({ children }) {
  return getUser() ? children : <Navigate to="/login" />
}

function PageTransition({ children }) {
  const location = useLocation()
  const [displayChildren, setDisplayChildren] = useState(children)
  const [transitionStage, setTransitionStage] = useState('page-enter')

  useEffect(() => {
    if (children !== displayChildren) {
      setTransitionStage('page-exit')
      const timer = setTimeout(() => {
        setDisplayChildren(children)
        setTransitionStage('page-enter')
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [children, location])

  return <div className={`page-transition ${transitionStage}`}>{displayChildren}</div>
}

function OfflineIndicator() {
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const goOffline = () => setOffline(true)
    const goOnline = () => setOffline(false)
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [])

  if (!offline) return null
  return <div className="offline-banner">Sin conexión</div>
}

function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' })

    function observe() {
      document.querySelectorAll('.reveal-on-scroll:not(.revealed)').forEach(el => observer.observe(el))
    }
    observe()
    const mo = new MutationObserver(observe)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { observer.disconnect(); mo.disconnect() }
  }, [])
}

function useRipple() {
  useEffect(() => {
    function handleClick(e) {
      const btn = e.target.closest('.btn')
      if (!btn) return
      const rect = btn.getBoundingClientRect()
      const size = Math.max(rect.width, rect.height)
      const x = e.clientX - rect.left - size / 2
      const y = e.clientY - rect.top - size / 2
      const ripple = document.createElement('span')
      ripple.className = 'ripple'
      ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`
      btn.appendChild(ripple)
      setTimeout(() => ripple.remove(), 500)
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])
}

function App() {
  const location = useLocation()
  useRipple()
  useScrollReveal()

  return (
    <>
      {getUser() && <Navbar />}
      <OfflineIndicator />
      <PageTransition key={location.pathname}>
        <Routes location={location}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/equipo/:id" element={<PrivateRoute><Equipo /></PrivateRoute>} />
          <Route path="/convocatoria/:id" element={<PrivateRoute><ConvocatoriaDetalle /></PrivateRoute>} />
          <Route path="/perfil" element={<PrivateRoute><Perfil /></PrivateRoute>} />
          <Route path="/calendario" element={<PrivateRoute><Calendario /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute><Admin /></PrivateRoute>} />
        </Routes>
      </PageTransition>
    </>
  )
}

export default App
