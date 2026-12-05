import { api, esperar, USAR_MOCK } from './api.js'
import { aseguradorasMock, recepcionesMock, vehiculosMock } from './mock.js'

let contadorMock = 0

export async function listarAseguradoras() {
  if (USAR_MOCK) {
    await esperar(100)
    return aseguradorasMock
  }
  return api('/recepciones/aseguradoras')
}

// Devuelve { id } de la recepción creada
export async function crearRecepcion(datos) {
  if (USAR_MOCK) {
    await esperar(500)
    contadorMock += 1
    const id = 100 + contadorMock
    const v = vehiculosMock.find((x) => x.id === datos.id_vehiculo)
    recepcionesMock.push({
      id,
      placa: v?.placa ?? '—',
      vehiculo: v ? `${v.marca} ${v.modelo}` : '—',
      cliente: v?.cliente.nombre ?? '—',
      motivo: datos.motivo_ingreso,
      tipoAtencion: datos.tipo_atencion,
      aseguradora: aseguradorasMock.find((a) => a.id === Number(datos.id_aseguradora))?.nombre ?? null,
      fecha: new Date().toLocaleDateString('en-CA'),
    })
    return { id }
  }
  return api('/recepciones', { metodo: 'POST', cuerpo: datos })
}
