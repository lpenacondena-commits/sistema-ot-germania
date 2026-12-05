import { api, esperar, USAR_MOCK } from './api.js'
import { repuestosMock } from './mock.js'

export async function listarRepuestos(q = '') {
  if (USAR_MOCK) {
    await esperar(200)
    const texto = q.trim().toLowerCase()
    return repuestosMock.filter((r) => !texto || r.codigo.toLowerCase().includes(texto) || r.descripcion.toLowerCase().includes(texto))
  }
  return api('/repuestos', { params: { q } })
}

export async function crearRepuesto(datos) {
  if (USAR_MOCK) {
    await esperar(300)
    if (repuestosMock.some((r) => r.codigo === datos.codigo.trim().toUpperCase())) {
      throw new Error('Ya existe un repuesto con ese código')
    }
    const nuevo = { id: repuestosMock.length + 1, codigo: datos.codigo.trim().toUpperCase(), descripcion: datos.descripcion.trim(), marca: datos.marca || null, stock: Number(datos.stock), precio: Number(datos.precio) }
    repuestosMock.push(nuevo)
    return nuevo
  }
  return api('/repuestos', { metodo: 'POST', cuerpo: datos })
}

export async function ajustarStock(id, cantidad) {
  if (USAR_MOCK) {
    await esperar(150)
    const r = repuestosMock.find((x) => x.id === id)
    if (!r || r.stock + cantidad < 0) throw new Error('El stock quedaría negativo')
    r.stock += cantidad
    return r
  }
  return api(`/repuestos/${id}/stock`, { metodo: 'PATCH', cuerpo: { cantidad } })
}
