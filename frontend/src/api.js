const API = '/api'

export function avatarColor(nombre) {
  let hash = 0
  for (let i = 0; i < nombre.length; i++) hash = nombre.charCodeAt(i) + ((hash << 5) - hash)
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 55%, 50%)`
}

function getToken() {
  return localStorage.getItem('token')
}

export function setToken(token) {
  localStorage.setItem('token', token)
}

export function removeToken() {
  localStorage.removeItem('token')
}

export function getUser() {
  const data = localStorage.getItem('usuario')
  return data ? JSON.parse(data) : null
}

export function setUser(usuario) {
  localStorage.setItem('usuario', JSON.stringify(usuario))
}

async function request(url, options = {}) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  try {
    const res = await fetch(API + url, { ...options, headers })
    if (res.status === 401) {
      removeToken()
      window.location.href = '/login'
      return null
    }
    if (res.status === 204 || res.headers.get('content-length') === '0') return null
    if (!res.ok) {
      const text = await res.text()
      let msg = 'Error del servidor'
      try { msg = JSON.parse(text).mensaje || JSON.parse(text).message || msg } catch {}
      return { error: msg }
    }
    const text = await res.text()
    if (!text) return null
    return JSON.parse(text)
  } catch {
    return { error: 'No se pudo conectar con el servidor' }
  }
}

export function login(email, password) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
}

export function register(nombre, email, password, rol) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify({ nombre, email, password, rol }) })
}

export function getEquipos() {
  return request('/equipos')
}

export function crearEquipo(nombre, deporte) {
  return request('/equipos', { method: 'POST', body: JSON.stringify({ nombre, deporte }) })
}

export function eliminarEquipo(id) {
  return request('/equipos/' + id, { method: 'DELETE' })
}

export function getRankingEquipos() {
  return request('/equipos/ranking')
}

export function getEquipo(id) {
  return request('/equipos/' + id)
}

export function editarEquipo(id, nombre, deporte, color, escudo) {
  return request('/equipos/' + id, { method: 'PUT', body: JSON.stringify({ nombre, deporte, color, escudo }) })
}

export function addJugador(equipoId, email) {
  return request('/equipos/' + equipoId + '/jugadores', { method: 'POST', body: JSON.stringify({ email }) })
}

export function removeJugador(equipoId, jugadorId) {
  return request('/equipos/' + equipoId + '/jugadores/' + jugadorId, { method: 'DELETE' })
}

export function getConvocatorias(equipoId) {
  return request('/equipos/' + equipoId + '/convocatorias')
}

export function crearConvocatoria(equipoId, data) {
  return request('/equipos/' + equipoId + '/convocatorias', { method: 'POST', body: JSON.stringify(data) })
}

export function getAsistencia(convocatoriaId) {
  return request('/convocatorias/' + convocatoriaId + '/asistencia')
}

export function confirmarAsistencia(convocatoriaId, estado) {
  return request('/convocatorias/' + convocatoriaId + '/asistencia', { method: 'PUT', body: JSON.stringify({ estado }) })
}

export function eliminarConvocatoria(id) {
  return request('/convocatorias/' + id, { method: 'DELETE' })
}

export function getEstadisticas(equipoId) {
  return request('/equipos/' + equipoId + '/estadisticas')
}

export function getEstadisticasMensual(equipoId) {
  return request('/equipos/' + equipoId + '/estadisticas/mensual')
}

export function getNotas(equipoId, jugadorId) {
  const q = jugadorId ? '?jugadorId=' + jugadorId : ''
  return request('/equipos/' + equipoId + '/notas' + q)
}

export function crearNota(equipoId, jugadorId, texto) {
  return request('/equipos/' + equipoId + '/notas', { method: 'POST', body: JSON.stringify({ jugadorId: String(jugadorId), texto }) })
}

export function eliminarNota(notaId) {
  return request('/equipos/notas/' + notaId, { method: 'DELETE' })
}

export function getPendientes() {
  return request('/convocatorias/pendientes')
}

export function getMensajes(equipoId) {
  return request('/equipos/' + equipoId + '/mensajes')
}

export function enviarMensaje(equipoId, texto) {
  return request('/equipos/' + equipoId + '/mensajes', { method: 'POST', body: JSON.stringify({ texto }) })
}

export function setCapitan(equipoId, capitanId) {
  return request('/equipos/' + equipoId + '/capitan', { method: 'PUT', body: JSON.stringify({ capitanId }) })
}

export function setResultado(convId, resultado) {
  return request('/convocatorias/' + convId + '/resultado', { method: 'PUT', body: JSON.stringify({ resultado }) })
}

export function getConvocatoriaInfo(id) {
  return request('/convocatorias/' + id + '/info')
}

export function getTodasConvocatorias() {
  return request('/convocatorias/todas')
}

export function getPerfil() {
  return request('/auth/perfil')
}

export function editarPerfil(nombre, password, foto) {
  const body = { nombre }
  if (password) body.password = password
  if (foto !== undefined) body.foto = foto
  return request('/auth/perfil', { method: 'PUT', body: JSON.stringify(body) })
}

export function getPerfilStats() {
  return request('/auth/perfil/stats')
}

export function getLigas(equipoId) {
  return request('/ligas/equipo/' + equipoId)
}

export function crearLiga(equipoId, nombre, temporada, grupo, isquadTorneoId) {
  return request('/ligas', { method: 'POST', body: JSON.stringify({ equipoId, nombre, temporada, grupo, isquadTorneoId: isquadTorneoId || '' }) })
}

export function eliminarLiga(id) {
  return request('/ligas/' + id, { method: 'DELETE' })
}

export function getPartidos(ligaId) {
  return request('/ligas/' + ligaId + '/partidos')
}

export function addPartido(ligaId, data) {
  return request('/ligas/' + ligaId + '/partidos', { method: 'POST', body: JSON.stringify(data) })
}

export function editarPartido(id, data) {
  return request('/ligas/partidos/' + id, { method: 'PUT', body: JSON.stringify(data) })
}

export function eliminarPartido(id) {
  return request('/ligas/partidos/' + id, { method: 'DELETE' })
}

export function getLigaStats(ligaId) {
  return request('/ligas/' + ligaId + '/stats')
}

export function getClasificacion(ligaId) {
  return request('/ligas/' + ligaId + '/clasificacion')
}

export function addClasificacion(ligaId, data) {
  return request('/ligas/' + ligaId + '/clasificacion', { method: 'POST', body: JSON.stringify(data) })
}

export function editarClasificacion(id, data) {
  return request('/ligas/clasificacion/' + id, { method: 'PUT', body: JSON.stringify(data) })
}

export function eliminarClasificacion(id) {
  return request('/ligas/clasificacion/' + id, { method: 'DELETE' })
}

export function sincronizarLiga(ligaId) {
  return request('/ligas/' + ligaId + '/sync', { method: 'POST' })
}

export function generarInvitacion(equipoId) {
  return request('/equipos/' + equipoId + '/invitacion', { method: 'POST' })
}

export function getInvitacion(equipoId) {
  return request('/equipos/' + equipoId + '/invitacion')
}

export function unirseEquipo(codigo) {
  return request('/equipos/unirse', { method: 'POST', body: JSON.stringify({ codigo }) })
}

export function getEncuestas(equipoId) {
  return request('/equipos/' + equipoId + '/encuestas')
}

export function crearEncuesta(equipoId, pregunta, opciones) {
  return request('/equipos/' + equipoId + '/encuestas', { method: 'POST', body: JSON.stringify({ pregunta, opciones }) })
}

export function votarEncuesta(encuestaId, opcion) {
  return request('/encuestas/' + encuestaId + '/votar', { method: 'POST', body: JSON.stringify({ opcion }) })
}

export function eliminarEncuesta(id) {
  return request('/encuestas/' + id, { method: 'DELETE' })
}

export function cerrarEncuesta(id) {
  return request('/encuestas/' + id + '/cerrar', { method: 'PUT' })
}

export function getMultas(equipoId) {
  return request('/equipos/' + equipoId + '/multas')
}

export function crearMulta(equipoId, jugadorId, motivo, cantidad) {
  return request('/equipos/' + equipoId + '/multas', { method: 'POST', body: JSON.stringify({ jugadorId: String(jugadorId), motivo, cantidad: String(cantidad) }) })
}

export function pagarMulta(id) {
  return request('/multas/' + id + '/pagar', { method: 'PUT' })
}

export function eliminarMulta(id) {
  return request('/multas/' + id, { method: 'DELETE' })
}

export function adminStats() {
  return request('/admin/stats')
}

export function adminUsuarios() {
  return request('/admin/usuarios')
}

export function adminEquipos() {
  return request('/admin/equipos')
}

export function adminConvocatorias() {
  return request('/admin/convocatorias')
}

export function adminMultas() {
  return request('/admin/multas')
}

export function adminEliminarUsuario(id) {
  return request('/admin/usuarios/' + id, { method: 'DELETE' })
}

export function adminCambiarRol(id, rol) {
  return request('/admin/usuarios/' + id + '/rol', { method: 'PUT', body: JSON.stringify({ rol }) })
}
