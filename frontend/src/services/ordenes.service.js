import { api, esperar, USAR_MOCK } from './api.js'
import { ordenesMock, avancesPorOt, repuestosOtMock, diagnosticosSinOtMock, hoyMock } from './mock.js'

export async function listarOrdenes({ estado = 'todos', q = '', sede = '', pagina = 1, porPagina = 5 } = {}) {
  if (USAR_MOCK) {
    await esperar()
    const texto = q.trim().toLowerCase()
    const filtradas = ordenesMock.filter(
      (o) =>
        (estado === 'todos' || o.estado === estado) &&
        (!sede || o.sede === sede) &&
        (!texto || [o.placa, o.codigo, o.cliente].some((c) => c.toLowerCase().includes(texto)))
    )
    const desde = (pagina - 1) * porPagina
    return { datos: filtradas.slice(desde, desde + porPagina), total: filtradas.length, pagina, porPagina }
  }
  return api('/ordenes', { params: { estado, q, sede, pagina, porPagina } })
}

export async function obtenerResumen() {
  if (USAR_MOCK) {
    await esperar(150)
    const contar = (e) => ordenesMock.filter((o) => o.estado === e).length
    return { enReparacion: contar('reparacion'), enAprobacion: contar('aprobacion'), terminadasHoy: hoyMock.terminadas, entregasPendientes: contar('terminada') }
  }
  return api('/ordenes/resumen')
}

export async function obtenerOrden(id) {
  if (USAR_MOCK) {
    await esperar()
    const orden = ordenesMock.find((o) => o.id === Number(id))
    if (!orden) throw new Error('La orden de trabajo no existe')
    const conRepuestos = [1, 4, 5].includes(orden.id)
    return {
      orden: { ...orden, fechaEmision: '2026-11-10', fechaEntregaReal: orden.fechaEntregaReal ?? (orden.estado === 'entregada' ? '2026-11-12' : null) },
      avances: (avancesPorOt[orden.id] ?? []).map((a) => ({ ...a })),
      repuestos: conRepuestos ? repuestosOtMock : [],
      aprobaciones: orden.tipoAtencion === 'Seguro'
        ? [{ estado: orden.estado === 'aprobacion' ? 'Pendiente' : 'Aprobado', montoSolicitado: orden.costoEstimado, montoAprobado: orden.estado === 'aprobacion' ? null : orden.costoEstimado, fechaEnvio: '2026-11-11', fechaRespuesta: null, observacion: null }]
        : [],
    }
  }
  return api(`/ordenes/${id}`)
}


// ---------- CU04: generar la orden de trabajo ----------

// Diagnósticos registrados que todavía no tienen OT
export async function listarDiagnosticosSinOt() {
  if (USAR_MOCK) {
    await esperar(250)
    return diagnosticosSinOtMock.map((d) => ({ ...d }))
  }
  return api('/ordenes/por-generar')
}

// Devuelve { id, codigo }
export async function generarOrden({ id_diagnostico, costo_estimado, fecha_estimada_entrega, observaciones }) {
  if (USAR_MOCK) {
    await esperar(500)
    const posicion = diagnosticosSinOtMock.findIndex((d) => d.id === id_diagnostico)
    if (posicion === -1) throw new Error('Ese diagnóstico ya tiene una OT o no existe')
    const [d] = diagnosticosSinOtMock.splice(posicion, 1)

    const id = Math.max(0, ...ordenesMock.map((o) => o.id)) + 1
    const codigo = `OT-2026-${String(id).padStart(6, '0')}`
    const sede = (() => {
      try { return JSON.parse(localStorage.getItem('usuario'))?.local || 'Germania San Luis' } catch { return 'Germania San Luis' }
    })()

    ordenesMock.push({
      id, codigo, placa: d.placa, vehiculo: d.vehiculo, cliente: d.cliente, sede, estado: 'emitida', avance: 0,
      fechaEstimada: fecha_estimada_entrega, tipoAtencion: d.tipoAtencion, aseguradora: d.aseguradora,
      costoEstimado: Number(costo_estimado), observaciones,
    })
    // un avance inicial (Pendiente) por cada área sugerida en el diagnóstico
    avancesPorOt[id] = [...new Set(d.hallazgos.map((h) => h.area_sugerida))].map((area) => ({
      area, estado: 'Pendiente', porcentaje: 0, comentario: 'Avance inicial',
    }))
    return { id, codigo }
  }
  return api('/ordenes', { metodo: 'POST', cuerpo: { id_diagnostico, costo_estimado, fecha_estimada_entrega, observaciones } })
}

// Emitida -> En reparación (atenciones particulares o de flota)
export async function iniciarReparacion(id) {
  if (USAR_MOCK) {
    await esperar(300)
    const orden = ordenesMock.find((o) => o.id === Number(id))
    if (!orden) throw new Error('La orden de trabajo no existe')
    if (orden.estado !== 'emitida') throw new Error('Solo se puede iniciar la reparación de una OT Emitida')
    if (orden.tipoAtencion === 'Seguro') throw new Error('La OT es por seguro: debe ser aprobada por la aseguradora')
    orden.estado = 'reparacion'
    return { id: orden.id }
  }
  return api(`/ordenes/${id}/iniciar-reparacion`, { metodo: 'POST' })
}

// ---------- CU09: entregar el vehículo y cerrar la OT ----------
export async function cerrarOrden(id, { observaciones }) {
  if (USAR_MOCK) {
    await esperar(400)
    const orden = ordenesMock.find((o) => o.id === Number(id))
    if (!orden) throw new Error('La orden de trabajo no existe')
    if (orden.estado !== 'terminada') throw new Error('Solo se puede cerrar una OT en estado Terminada')
    orden.estado = 'entregada'
    orden.fechaEntregaReal = new Date().toLocaleDateString('en-CA')
    if (observaciones) orden.observaciones = observaciones
    return { id: orden.id }
  }
  return api(`/ordenes/${id}/cerrar`, { metodo: 'POST', cuerpo: { observaciones } })
}
