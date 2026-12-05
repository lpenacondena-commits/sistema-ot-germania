import { api, esperar, USAR_MOCK } from './api.js'
import { avancesPorOt, hoyMock, ordenesMock } from './mock.js'

export const estadoSegunPorcentaje = (porcentaje) =>
  porcentaje >= 100 ? 'Terminado' : porcentaje <= 0 ? 'Pendiente' : 'En proceso'

// Devuelve { terminada: true } si con este avance todas las áreas quedaron terminadas
export async function registrarAvance(idOt, { area, porcentaje, comentario }) {
  const estado = estadoSegunPorcentaje(porcentaje)

  if (USAR_MOCK) {
    await esperar(350)
    const orden = ordenesMock.find((o) => o.id === Number(idOt))
    if (!orden) throw new Error('La orden de trabajo no existe')
    if (orden.estado !== 'reparacion') throw new Error('Solo se registran avances en OT que están En reparación')

    const lista = avancesPorOt[idOt] ?? []
    const actual = lista.find((a) => a.area === area)
    if (!actual) throw new Error('La OT no tiene asignada esa área')

    actual.porcentaje = porcentaje
    actual.estado = estado
    actual.comentario = comentario || null
    orden.avance = Math.round(lista.reduce((suma, a) => suma + a.porcentaje, 0) / lista.length)

    const terminada = lista.every((a) => a.estado === 'Terminado')
    if (terminada) {
      orden.estado = 'terminada'
      hoyMock.terminadas += 1
    }
    return { terminada }
  }
  return api('/avances', { metodo: 'POST', cuerpo: { id_ot: Number(idOt), area, estado, porcentaje, comentario } })
}
