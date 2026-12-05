const BASE = import.meta.env.VITE_API_URL || '/api'

// Modo demostración: activo salvo que VITE_USE_MOCK sea 'false'
export const USAR_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export const esperar = (ms = 300) => new Promise((resolver) => setTimeout(resolver, ms))

function leerToken() {
  try {
    return JSON.parse(localStorage.getItem('usuario'))?.token ?? null
  } catch {
    return null
  }
}

/**
 * Llama al backend y devuelve el contenido de "datos".
 * Lanza un Error con el mensaje del servidor si algo sale mal (error.estado = código HTTP).
 */
export async function api(ruta, { metodo = 'GET', cuerpo, params } = {}) {
  const url = new URL(BASE + ruta, window.location.origin)
  Object.entries(params || {}).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(clave, valor)
  })

  const token = leerToken()
  let respuesta
  try {
    respuesta = await fetch(url, {
      method: metodo,
      headers: {
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está encendido el backend?')
  }

  const contenido = await respuesta.json().catch(() => ({}))

  if (respuesta.status === 401 && ruta !== '/auth/login') {
    localStorage.removeItem('usuario')
    window.location.href = '/login'
  }
  if (!respuesta.ok) {
    const error = new Error(contenido.mensaje || `Error ${respuesta.status}`)
    error.estado = respuesta.status
    throw error
  }
  return contenido.datos
}
