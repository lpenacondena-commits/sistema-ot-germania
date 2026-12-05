// Estados de la OT: clave que usa el frontend -> texto guardado en la base de datos
export const ESTADOS = {
  emitida: 'Emitida',
  aprobacion: 'En aprobación',
  reparacion: 'En reparación',
  terminada: 'Terminada',
  entregada: 'Entregada',
  anulada: 'Anulada',
}

export const claveEstado = (texto) =>
  Object.keys(ESTADOS).find((k) => ESTADOS[k] === texto) ?? 'emitida'
