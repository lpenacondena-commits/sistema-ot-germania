import { api, esperar, USAR_MOCK } from './api.js'
import { vehiculosMock } from './mock.js'

// Devuelve el vehículo o null si no está registrado
export async function buscarVehiculo(placa) {
  const buscada = placa.trim().toUpperCase()
  if (USAR_MOCK) {
    await esperar(300)
    return vehiculosMock.find((v) => v.placa === buscada) ?? null
  }
  try {
    return await api(`/vehiculos/placa/${encodeURIComponent(buscada)}`)
  } catch (error) {
    if (error.estado === 404) return null
    throw error
  }
}

// Registra al cliente (si no existe) y al vehículo
export async function registrarVehiculo({ cliente, vehiculo }) {
  if (USAR_MOCK) {
    await esperar(400)
    const nuevo = {
      id: vehiculosMock.length + 1,
      placa: vehiculo.placa.trim().toUpperCase(),
      marca: vehiculo.marca, modelo: vehiculo.modelo, anio: vehiculo.anio, color: vehiculo.color,
      cliente: { id: vehiculosMock.length + 1, nombre: cliente.nombre_razon_social, tipoDocumento: cliente.tipo_documento, nroDocumento: cliente.nro_documento, telefono: cliente.telefono },
    }
    vehiculosMock.push(nuevo)
    return nuevo
  }
  return api('/vehiculos', { metodo: 'POST', cuerpo: { cliente, vehiculo } })
}
