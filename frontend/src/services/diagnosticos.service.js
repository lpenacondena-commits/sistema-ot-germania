import { api, esperar, USAR_MOCK } from './api.js'
import { diagnosticosSinOtMock, recepcionesMock } from './mock.js'

// Recepciones que todavía no tienen checklist de diagnóstico
export async function listarPendientes() {
  if (USAR_MOCK) {
    await esperar(250)
    return recepcionesMock.map((r) => ({ ...r }))
  }
  return api('/diagnosticos/pendientes')
}

/**
 * Guarda el checklist de una recepción.
 * datos = { id_recepcion, observacion_general, hallazgos: [{ zona_sistema, hallazgo, severidad, area_sugerida }] }
 */
export async function registrarDiagnostico(datos) {
  if (USAR_MOCK) {
    await esperar(500)
    const posicion = recepcionesMock.findIndex((r) => r.id === datos.id_recepcion)
    if (posicion === -1) throw new Error('La recepción ya tiene diagnóstico o no existe')
    const [r] = recepcionesMock.splice(posicion, 1)
    diagnosticosSinOtMock.push({
      id: 500 + r.id, placa: r.placa, vehiculo: r.vehiculo, cliente: r.cliente, tipoAtencion: r.tipoAtencion,
      aseguradora: r.aseguradora ?? null, fecha: new Date().toLocaleDateString('en-CA'),
      observacion: datos.observacion_general ?? '', hallazgos: datos.hallazgos,
    })
    return { id: 500 + r.id }
  }
  return api('/diagnosticos', { metodo: 'POST', cuerpo: datos })
}
