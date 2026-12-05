// Estados de la OT: clave -> texto y clase de color (ver dashboard.css)
export const ESTADOS = {
  emitida: { texto: 'Emitida', clase: 'status-emitida' },
  aprobacion: { texto: 'En aprobación', clase: 'status-aprobacion' },
  reparacion: { texto: 'En reparación', clase: 'status-in-repair' },
  terminada: { texto: 'Terminada', clase: 'status-completed' },
  entregada: { texto: 'Entregada', clase: 'status-entregada' },
  anulada: { texto: 'Anulada', clase: 'status-emitida' },
}

export const FILTROS = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'reparacion', texto: 'En reparación' },
  { valor: 'aprobacion', texto: 'En aprobación' },
  { valor: 'emitida', texto: 'Emitida' },
  { valor: 'terminada', texto: 'Terminada' },
  { valor: 'entregada', texto: 'Entregada' },
]

export const COMBUSTIBLES = ['Reserva', '1/4', '1/2', '3/4', 'Lleno']
export const TIPOS_ATENCION = ['Particular', 'Seguro', 'Flota']
export const TIPOS_DOCUMENTO = ['DNI', 'RUC', 'CE']
export const STOCK_BAJO = 2

export const AREAS = ['Planchado', 'Pintura', 'Mecánica']
export const SEVERIDADES = ['Leve', 'Moderada', 'Grave']
export const ZONAS_SUGERIDAS = [
  'Parachoques delantero', 'Parachoques trasero', 'Capó', 'Puerta delantera', 'Puerta trasera', 'Guardabarros',
  'Techo', 'Luneta / parabrisas', 'Motor', 'Frenos', 'Suspensión', 'Sistema eléctrico', 'Transmisión',
]

export const SEDES = ['Germania Surco', 'Germania San Luis', 'Germania La Molina', 'Germania Ate']

// Quién puede gestionar aseguradoras y registrar sus respuestas (CU05)
export const ROLES_ASEGURADORAS = ['Asesor de servicio', 'Administrador']
// Quién puede ver los reportes (CU11)
export const ROLES_REPORTES = ['Administrador', 'Jefe de taller']
