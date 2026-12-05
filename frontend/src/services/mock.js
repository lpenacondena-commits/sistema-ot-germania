// Datos de ejemplo para el modo demostración (se usan cuando VITE_USE_MOCK no es 'false')

export const ordenesMock = [
  { id: 1, codigo: 'OT-2026-000001', placa: 'ABC-123', vehiculo: 'Toyota Yaris', cliente: 'Juan Pérez Rojas', sede: 'Germania San Luis', estado: 'reparacion', avance: 80, fechaEstimada: '2026-11-25', tipoAtencion: 'Particular', aseguradora: null, costoEstimado: 1800 },
  { id: 2, codigo: 'OT-2026-000002', placa: 'XYZ-789', vehiculo: 'Hyundai H1', cliente: 'Transportes Ejemplo S.A.C.', sede: 'Germania San Luis', estado: 'aprobacion', avance: 0, fechaEstimada: '2026-11-28', tipoAtencion: 'Seguro', aseguradora: 'Rímac Seguros', costoEstimado: 950 },
  { id: 3, codigo: 'OT-2026-000003', placa: 'DEF-456', vehiculo: 'Kia Rio', cliente: 'Luis Ramos', sede: 'Germania Ate', estado: 'emitida', avance: 0, fechaEstimada: '2026-11-30', tipoAtencion: 'Particular', aseguradora: null, costoEstimado: 620 },
  { id: 4, codigo: 'OT-2026-000004', placa: 'KLR-789', vehiculo: 'Nissan Sentra', cliente: 'Ana Torres', sede: 'Germania Surco', estado: 'terminada', avance: 100, fechaEstimada: '2026-11-18', tipoAtencion: 'Seguro', aseguradora: 'Pacífico Seguros', costoEstimado: 2400 },
  { id: 5, codigo: 'OT-2026-000005', placa: 'MNP-321', vehiculo: 'Chevrolet Spark', cliente: 'Rosa Díaz', sede: 'Germania La Molina', estado: 'entregada', avance: 100, fechaEstimada: '2026-11-12', tipoAtencion: 'Particular', aseguradora: null, costoEstimado: 780 },
  { id: 6, codigo: 'OT-2026-000006', placa: 'QWE-654', vehiculo: 'Toyota Corolla', cliente: 'Marco Salas', sede: 'Germania Surco', estado: 'reparacion', avance: 45, fechaEstimada: '2026-11-27', tipoAtencion: 'Flota', aseguradora: null, costoEstimado: 3100 },
  { id: 7, codigo: 'OT-2026-000007', placa: 'RTY-852', vehiculo: 'Kia Sportage', cliente: 'Elena Vargas', sede: 'Germania San Luis', estado: 'reparacion', avance: 10, fechaEstimada: '2026-12-01', tipoAtencion: 'Seguro', aseguradora: 'Mapfre Perú', costoEstimado: 1950 },
]

export const avancesMock = [
  { area: 'Planchado', estado: 'Terminado', porcentaje: 100, comentario: 'Planchado concluido' },
  { area: 'Pintura', estado: 'En proceso', porcentaje: 60, comentario: null },
]

export const repuestosOtMock = [
  { codigo: 'PAR-0001', descripcion: 'Parachoques delantero', cantidad: 1, precio: 450, subtotal: 450 },
  { codigo: 'PIN-0001', descripcion: 'Pintura base (litro)', cantidad: 2, precio: 95, subtotal: 190 },
]

export const repuestosMock = [
  { id: 1, codigo: 'PAR-0001', descripcion: 'Parachoques delantero', marca: 'Toyota', stock: 4, precio: 450 },
  { id: 2, codigo: 'FAR-0001', descripcion: 'Faro delantero derecho', marca: 'Toyota', stock: 3, precio: 280 },
  { id: 3, codigo: 'PIN-0001', descripcion: 'Pintura base (litro)', marca: null, stock: 18, precio: 95 },
  { id: 4, codigo: 'FIL-0007', descripcion: 'Filtro de aceite', marca: 'Hyundai', stock: 1, precio: 35 },
]

export const aseguradorasMock = [
  { id: 1, nombre: 'Rímac Seguros' },
  { id: 2, nombre: 'Pacífico Seguros' },
  { id: 3, nombre: 'Mapfre Perú' },
  { id: 4, nombre: 'La Positiva' },
]

export const vehiculosMock = [
  { id: 1, placa: 'ABC-123', marca: 'Toyota', modelo: 'Yaris', anio: 2019, color: 'Gris',
    cliente: { id: 1, nombre: 'Juan Pérez Rojas', tipoDocumento: 'DNI', nroDocumento: '45879632', telefono: '987654321' } },
  { id: 2, placa: 'XYZ-789', marca: 'Hyundai', modelo: 'H1', anio: 2021, color: 'Blanco',
    cliente: { id: 2, nombre: 'Transportes Ejemplo S.A.C.', tipoDocumento: 'RUC', nroDocumento: '20999999991', telefono: '014567890' } },
]

export const usuariosMock = [
  { usuario: 'asesor1', clave: '1234', nombre: 'Carlos Mendoza', rol: 'Asesor de servicio', local: 'Germania San Luis' },
  { usuario: 'almacen1', clave: '1234', nombre: 'Rosa Torres', rol: 'Almacenero', local: 'Germania San Luis' },
  { usuario: 'admin', clave: '1234', nombre: 'Administrador Sistema', rol: 'Administrador', local: 'Germania San Luis' },
]


// Avance por área de cada OT (se modifica al registrar avances en el modo demostración)
const inicial = [{ area: 'Planchado', estado: 'Pendiente', porcentaje: 0, comentario: 'Avance inicial' }]
const hecho = (area) => ({ area, estado: 'Terminado', porcentaje: 100, comentario: null })
export const avancesPorOt = {
  1: [
    { area: 'Planchado', estado: 'Terminado', porcentaje: 100, comentario: 'Planchado concluido' },
    { area: 'Pintura', estado: 'En proceso', porcentaje: 60, comentario: null },
  ],
  2: inicial.map((a) => ({ ...a })),
  3: inicial.map((a) => ({ ...a })),
  4: [hecho('Planchado'), hecho('Pintura')],
  5: [hecho('Planchado'), hecho('Pintura')],
  6: [{ area: 'Mecánica', estado: 'En proceso', porcentaje: 45, comentario: null }],
  7: [
    { area: 'Planchado', estado: 'En proceso', porcentaje: 20, comentario: null },
    { area: 'Pintura', estado: 'Pendiente', porcentaje: 0, comentario: null },
  ],
}

// Recepciones que todavía no tienen diagnóstico
export const recepcionesMock = [
  { id: 98, placa: 'BCD-111', vehiculo: 'Mazda CX-5', cliente: 'Patricia León', motivo: 'Choque en la parte trasera', tipoAtencion: 'Seguro', aseguradora: 'Mapfre Perú', fecha: '2026-11-20' },
  { id: 99, placa: 'FGH-222', vehiculo: 'Suzuki Swift', cliente: 'Carlos Vega', motivo: 'Ruido en la suspensión delantera', tipoAtencion: 'Particular', fecha: '2026-11-21' },
]


// Diagnósticos ya registrados que todavía no tienen orden de trabajo
export const diagnosticosSinOtMock = [
  {
    id: 901, placa: 'JKL-333', vehiculo: 'Honda Civic', cliente: 'Sandra Quispe', tipoAtencion: 'Particular',
    aseguradora: null, fecha: '2026-11-20', observacion: 'Daño en la parte frontal',
    hallazgos: [
      { zona_sistema: 'Capó', hallazgo: 'Abolladura leve', severidad: 'Leve', area_sugerida: 'Planchado' },
      { zona_sistema: 'Capó', hallazgo: 'Rayones en la pintura', severidad: 'Leve', area_sugerida: 'Pintura' },
    ],
  },
  {
    id: 902, placa: 'MNB-444', vehiculo: 'Volkswagen Gol', cliente: 'Jorge Medina', tipoAtencion: 'Seguro',
    aseguradora: 'La Positiva', fecha: '2026-11-21', observacion: '',
    hallazgos: [{ zona_sistema: 'Puerta trasera', hallazgo: 'Hundimiento por choque lateral', severidad: 'Moderada', area_sugerida: 'Planchado' }],
  },
]

// Contador de OT terminadas hoy (sube cuando una OT termina todas sus áreas)
export const hoyMock = { terminadas: 1 }
