import { api, esperar, USAR_MOCK } from './api.js'
import { usuariosAdminMock, rolesMock, localesMock } from './mock.js'

const REPETIDO = 'Ya existe un registro con ese dato (por ejemplo, el usuario, el DNI o el correo).'

export async function listarUsuarios({ q = '', rol = '', estado = 'todos' } = {}) {
  if (USAR_MOCK) {
    await esperar(250)
    const texto = q.trim().toLowerCase()
    return usuariosAdminMock
      .filter((u) =>
        (!texto || [u.usuario, u.nombre, u.dni].some((c) => c.toLowerCase().includes(texto))) &&
        (!rol || u.rol === rol) &&
        (estado === 'todos' || u.estado === estado))
      .map((u) => ({ ...u }))
  }
  return api('/usuarios', { params: { q, rol, estado } })
}

// { roles: [{ id, nombre }], locales: [{ id, nombre }] }
export async function obtenerCatalogos() {
  if (USAR_MOCK) {
    await esperar(100)
    return { roles: rolesMock, locales: localesMock }
  }
  return api('/usuarios/catalogos')
}

function repetido(id, d) {
  const otro = usuariosAdminMock.find((u) => u.id !== id && (u.dni === d.dni || u.correo === d.correo || (d.usuario && u.usuario === d.usuario)))
  if (otro) throw new Error(REPETIDO)
}

// datos = { nombres, apellidos, dni, correo, usuario, clave, id_rol, id_local }
export async function crearUsuario(datos) {
  if (USAR_MOCK) {
    await esperar(400)
    repetido(0, datos)
    const rol = rolesMock.find((r) => r.id === Number(datos.id_rol))
    const sede = localesMock.find((l) => l.id === Number(datos.id_local))
    const id = Math.max(0, ...usuariosAdminMock.map((u) => u.id)) + 1
    const nuevo = {
      id, usuario: datos.usuario, nombres: datos.nombres, apellidos: datos.apellidos, nombre: `${datos.nombres} ${datos.apellidos}`,
      dni: datos.dni, correo: datos.correo, idRol: rol.id, rol: rol.nombre, idLocal: sede.id, sede: sede.nombre, estado: 'Activo',
    }
    usuariosAdminMock.push(nuevo)
    return { ...nuevo }
  }
  return api('/usuarios', { metodo: 'POST', cuerpo: datos })
}

// No cambia el usuario ni la contraseña
export async function actualizarUsuario(id, datos) {
  if (USAR_MOCK) {
    await esperar(400)
    const u = usuariosAdminMock.find((x) => x.id === id)
    if (!u) throw new Error('El usuario no existe')
    repetido(id, { dni: datos.dni, correo: datos.correo })
    const rol = rolesMock.find((r) => r.id === Number(datos.id_rol))
    const sede = localesMock.find((l) => l.id === Number(datos.id_local))
    Object.assign(u, {
      nombres: datos.nombres, apellidos: datos.apellidos, nombre: `${datos.nombres} ${datos.apellidos}`, dni: datos.dni, correo: datos.correo,
      idRol: rol.id, rol: rol.nombre, idLocal: sede.id, sede: sede.nombre,
    })
    return { ...u }
  }
  return api(`/usuarios/${id}`, { metodo: 'PUT', cuerpo: datos })
}

export async function restablecerClave(id, clave) {
  if (USAR_MOCK) {
    await esperar(300)
    if (!usuariosAdminMock.some((u) => u.id === id)) throw new Error('El usuario no existe')
    return { id }
  }
  return api(`/usuarios/${id}/clave`, { metodo: 'POST', cuerpo: { clave } })
}

export async function cambiarEstadoUsuario(id, estado) {
  if (USAR_MOCK) {
    await esperar(250)
    const u = usuariosAdminMock.find((x) => x.id === id)
    if (!u) throw new Error('El usuario no existe')
    u.estado = estado
    return { ...u }
  }
  return api(`/usuarios/${id}/estado`, { metodo: 'PATCH', cuerpo: { estado } })
}
