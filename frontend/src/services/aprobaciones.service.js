import { api, esperar, USAR_MOCK } from './api.js'
import { aprobacionesMock, aseguradorasMock, ordenesMock } from './mock.js'

const hoy = () => new Date().toLocaleDateString('en-CA')
const texto = (v) => (v ?? '').toString().trim()

// ---------- aprobaciones ----------

export async function listarAprobaciones({ estado = 'todos', q = '' } = {}) {
  if (USAR_MOCK) {
    await esperar(250)
    const t = q.trim().toLowerCase()
    return aprobacionesMock
      .filter((a) => (estado === 'todos' || a.estado === estado) &&
        (!t || [a.codigo, a.placa, a.aseguradora].some((c) => (c ?? '').toLowerCase().includes(t))))
      .sort((a, b) => b.id - a.id)
      .map((a) => ({ ...a }))
  }
  return api('/aprobaciones', { params: { estado, q } })
}

// OT por seguro que todavía no se enviaron a la aseguradora
export async function listarPorEnviar() {
  if (USAR_MOCK) {
    await esperar(200)
    return ordenesMock
      .filter((o) => o.tipoAtencion === 'Seguro' && ['emitida', 'aprobacion'].includes(o.estado) &&
        !aprobacionesMock.some((a) => a.idOt === o.id && a.estado === 'Pendiente'))
      .map((o) => ({
        id: o.id, codigo: o.codigo, placa: o.placa, vehiculo: o.vehiculo, aseguradora: o.aseguradora,
        nroSiniestro: o.nroSiniestro ?? `SIN-${40000 + o.id}`, costoEstimado: o.costoEstimado, fechaEmision: o.fechaEmision ?? hoy(),
      }))
  }
  return api('/aprobaciones/por-enviar')
}

// { pendientes, aprobadas, observadas, rechazadas, porEnviar, aseguradoras }
export async function obtenerResumenAprobaciones() {
  if (USAR_MOCK) {
    await esperar(100)
    const contar = (e) => aprobacionesMock.filter((a) => a.estado === e).length
    return {
      pendientes: contar('Pendiente'), aprobadas: contar('Aprobado'), observadas: contar('Observado'), rechazadas: contar('Rechazado'),
      porEnviar: (await listarPorEnviar()).length, aseguradoras: aseguradorasMock.length,
    }
  }
  return api('/aprobaciones/resumen')
}

export async function enviarAprobacion(idOt) {
  if (USAR_MOCK) {
    await esperar(350)
    const o = ordenesMock.find((x) => x.id === Number(idOt))
    if (!o) throw new Error('La orden de trabajo no existe')
    if (o.tipoAtencion !== 'Seguro') throw new Error('Solo las OT por seguro se envían a la aseguradora')
    if (!['emitida', 'aprobacion'].includes(o.estado)) throw new Error('Solo se puede enviar una OT que esté Emitida o En aprobación')
    if (aprobacionesMock.some((a) => a.idOt === o.id && a.estado === 'Pendiente')) throw new Error('La OT ya tiene una solicitud pendiente de respuesta')
    const id = Math.max(0, ...aprobacionesMock.map((a) => a.id)) + 1
    aprobacionesMock.push({
      id, idOt: o.id, codigo: o.codigo, placa: o.placa, vehiculo: o.vehiculo, aseguradora: o.aseguradora,
      nroSiniestro: o.nroSiniestro ?? `SIN-${40000 + o.id}`, estado: 'Pendiente', montoSolicitado: o.costoEstimado, montoAprobado: null,
      fechaEnvio: hoy(), fechaRespuesta: null, observacion: null,
    })
    o.estado = 'aprobacion'
    return { id }
  }
  return api('/aprobaciones/enviar', { metodo: 'POST', cuerpo: { id_ot: Number(idOt) } })
}

// estado: 'Aprobado' | 'Observado' | 'Rechazado'
export async function responderAprobacion(id, { estado, monto_aprobado, observacion }) {
  if (USAR_MOCK) {
    await esperar(400)
    const a = aprobacionesMock.find((x) => x.id === id)
    if (!a) throw new Error('La solicitud de aprobación no existe')
    if (a.estado !== 'Pendiente') throw new Error('Esa solicitud ya tiene respuesta')
    if (estado !== 'Aprobado' && !texto(observacion)) throw new Error('Escribe la observación de la aseguradora')
    let monto = null
    if (estado === 'Aprobado') {
      monto = monto_aprobado === '' || monto_aprobado == null ? a.montoSolicitado : Number(monto_aprobado)
      if (!Number.isFinite(monto) || monto <= 0) throw new Error('El monto aprobado debe ser un número mayor a 0')
    }
    Object.assign(a, { estado, montoAprobado: monto, fechaRespuesta: hoy(), observacion: texto(observacion) || null })
    const o = ordenesMock.find((x) => x.id === a.idOt)
    if (o && estado === 'Aprobado') o.estado = 'reparacion'
    if (o && estado === 'Rechazado') o.estado = 'anulada'
    return { id }
  }
  return api(`/aprobaciones/${id}/responder`, { metodo: 'POST', cuerpo: { estado, monto_aprobado, observacion } })
}

// ---------- aseguradoras ----------

function validar(d) {
  if (!texto(d.nombre)) throw new Error('El nombre de la aseguradora es obligatorio')
  if (!/^\d{11}$/.test(texto(d.ruc))) throw new Error('El RUC debe tener 11 dígitos')
  if (texto(d.telefono) && !/^[0-9+\-\s]{6,15}$/.test(texto(d.telefono))) throw new Error('El teléfono no es válido')
  if (texto(d.correo) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto(d.correo))) throw new Error('El correo no es válido')
}

export async function listarAseguradoras() {
  if (USAR_MOCK) {
    await esperar(200)
    return aseguradorasMock.map((a) => ({
      ...a,
      ordenes: ordenesMock.filter((o) => o.aseguradora === a.nombre).length,
      pendientes: aprobacionesMock.filter((p) => p.aseguradora === a.nombre && p.estado === 'Pendiente').length,
    }))
  }
  return api('/aprobaciones/aseguradoras')
}

export async function crearAseguradora(datos) {
  if (USAR_MOCK) {
    await esperar(350)
    validar(datos)
    if (aseguradorasMock.some((a) => a.ruc === texto(datos.ruc))) throw new Error('Ya existe un registro con ese dato (por ejemplo, el RUC).')
    const nueva = {
      id: Math.max(0, ...aseguradorasMock.map((a) => a.id)) + 1, nombre: texto(datos.nombre), ruc: texto(datos.ruc),
      contacto: texto(datos.contacto) || null, telefono: texto(datos.telefono) || null, correo: texto(datos.correo) || null,
    }
    aseguradorasMock.push(nueva)
    return { ...nueva, ordenes: 0, pendientes: 0 }
  }
  return api('/aprobaciones/aseguradoras', { metodo: 'POST', cuerpo: datos })
}

export async function actualizarAseguradora(id, datos) {
  if (USAR_MOCK) {
    await esperar(350)
    validar(datos)
    const a = aseguradorasMock.find((x) => x.id === id)
    if (!a) throw new Error('La aseguradora no existe')
    if (aseguradorasMock.some((x) => x.id !== id && x.ruc === texto(datos.ruc))) throw new Error('Ya existe un registro con ese dato (por ejemplo, el RUC).')
    Object.assign(a, {
      nombre: texto(datos.nombre), ruc: texto(datos.ruc), contacto: texto(datos.contacto) || null,
      telefono: texto(datos.telefono) || null, correo: texto(datos.correo) || null,
    })
    return { ...a }
  }
  return api(`/aprobaciones/aseguradoras/${id}`, { metodo: 'PUT', cuerpo: datos })
}
