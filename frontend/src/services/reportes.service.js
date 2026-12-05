import { api, esperar, USAR_MOCK } from './api.js'
import { ordenesMock, repuestosOtMock } from './mock.js'
import { ESTADOS } from '../utils/constantes.js'

const OT_CON_REPUESTOS = [1, 4, 5]

/**
 * Reporte general de OT (CU11). Filtros opcionales: desde / hasta (fecha de emisión) y sede.
 * Devuelve { totales, porEstado, porSede, porTipo, repuestos }.
 */
export async function obtenerReporte({ desde = '', hasta = '', sede = '' } = {}) {
  if (USAR_MOCK) {
    await esperar(300)
    if (desde && hasta && desde > hasta) throw new Error('La fecha "desde" no puede ser posterior a "hasta"')
    const ordenes = ordenesMock.filter((o) => {
      const f = o.fechaEmision ?? new Date().toLocaleDateString('en-CA')
      return (!sede || o.sede === sede) && (!desde || f >= desde) && (!hasta || f <= hasta)
    })
    const contar = (clave) => {
      const mapa = new Map()
      ordenes.forEach((o) => mapa.set(o[clave], (mapa.get(o[clave]) ?? 0) + 1))
      return [...mapa.entries()].map(([k, total]) => ({ k, total })).sort((a, b) => b.total - a.total)
    }
    const entregadas = ordenes.filter((o) => o.estado === 'entregada')
    const dias = entregadas
      .filter((o) => o.fechaEntregaReal || o.id === 5)
      .map((o) => (new Date(o.fechaEntregaReal ?? '2026-11-12') - new Date(o.fechaEmision)) / 86400000)
    const sedes = new Map()
    ordenes.forEach((o) => {
      const s = sedes.get(o.sede) ?? { sede: o.sede, total: 0, costo: 0 }
      s.total += 1
      s.costo += o.costoEstimado
      sedes.set(o.sede, s)
    })
    const usadas = ordenes.filter((o) => OT_CON_REPUESTOS.includes(o.id)).length
    return {
      totales: {
        ordenes: ordenes.length,
        costoEstimado: ordenes.reduce((suma, o) => suma + o.costoEstimado, 0),
        entregadas: entregadas.length,
        diasPromedioEntrega: dias.length ? Number((dias.reduce((a, b) => a + b, 0) / dias.length).toFixed(1)) : null,
      },
      porEstado: contar('estado').map(({ k, total }) => ({ estado: k, texto: ESTADOS[k]?.texto ?? k, total })),
      porSede: [...sedes.values()].sort((a, b) => b.total - a.total),
      porTipo: contar('tipoAtencion').map(({ k, total }) => ({ tipo: k, total })),
      repuestos: usadas
        ? repuestosOtMock.map((r) => ({ codigo: r.codigo, descripcion: r.descripcion, cantidad: r.cantidad * usadas, total: r.subtotal * usadas }))
        : [],
    }
  }
  return api('/reportes', { params: { desde, hasta, sede } })
}
