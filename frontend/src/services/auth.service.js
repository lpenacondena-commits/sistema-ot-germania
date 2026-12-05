import { api, esperar, USAR_MOCK } from './api.js'
import { usuariosMock } from './mock.js'

// Devuelve { usuario, nombre, rol, local, token }
export async function iniciarSesion(usuario, clave) {
  if (USAR_MOCK) {
    await esperar(500)
    const encontrado = usuariosMock.find((u) => u.usuario === usuario && u.clave === clave)
    if (!encontrado) throw new Error('Usuario o contraseña incorrectos')
    return { usuario: encontrado.usuario, nombre: encontrado.nombre, rol: encontrado.rol, local: encontrado.local, token: 'token-demo' }
  }
  return api('/auth/login', { metodo: 'POST', cuerpo: { usuario, clave } })
}
