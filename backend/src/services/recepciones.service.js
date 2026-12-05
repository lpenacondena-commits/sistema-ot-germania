import { consultar, sql } from '../config/db.js'
import { ErrorHttp } from '../utils/respuestas.js'

const COMBUSTIBLES = ['Reserva', '1/4', '1/2', '3/4', 'Lleno']
const ATENCIONES = ['Particular', 'Seguro', 'Flota']

export async function crear(datos, usuario) {
  const idVehiculo = Number(datos.id_vehiculo)
  const km = Number(datos.kilometraje)

  if (!Number.isInteger(idVehiculo) || idVehiculo <= 0) throw new ErrorHttp(400, 'Debes seleccionar un vehículo')
  if (!Number.isInteger(km) || km < 0) throw new ErrorHttp(400, 'El kilometraje debe ser un número entero mayor o igual a 0')
  if (!COMBUSTIBLES.includes(datos.nivel_combustible)) throw new ErrorHttp(400, 'Nivel de combustible no válido')
  if (!datos.motivo_ingreso?.trim()) throw new ErrorHttp(400, 'El motivo de ingreso es obligatorio')
  if (!ATENCIONES.includes(datos.tipo_atencion)) throw new ErrorHttp(400, 'Tipo de atención no válido')

  const esSeguro = datos.tipo_atencion === 'Seguro'
  if (esSeguro && (!datos.id_aseguradora || !datos.nro_siniestro?.trim())) {
    throw new ErrorHttp(400, 'Una atención por seguro requiere la aseguradora y el número de siniestro')
  }

  const filas = await consultar(
    `INSERT INTO recepcion (id_vehiculo, id_usuario, id_local, id_aseguradora, kilometraje,
                            nivel_combustible, motivo_ingreso, tipo_atencion, nro_siniestro, observaciones)
     OUTPUT INSERTED.id_recepcion
     VALUES (@vehiculo, @usuario, @local, @aseguradora, @km, @combustible, @motivo, @atencion, @siniestro, @obs)`,
    {
      vehiculo: [sql.Int, idVehiculo],
      usuario: [sql.Int, usuario.id],
      local: [sql.Int, usuario.idLocal],
      aseguradora: [sql.Int, esSeguro ? Number(datos.id_aseguradora) : null],
      km: [sql.Int, km],
      combustible: [sql.NVarChar(7), datos.nivel_combustible],
      motivo: [sql.NVarChar(255), datos.motivo_ingreso.trim()],
      atencion: [sql.NVarChar(10), datos.tipo_atencion],
      siniestro: [sql.VarChar(30), esSeguro ? datos.nro_siniestro.trim() : null],
      obs: [sql.NVarChar(255), datos.observaciones?.trim() || null],
    }
  )
  return { id: filas[0].id_recepcion }
}

export async function recientes() {
  const filas = await consultar(
    `SELECT TOP 10 r.id_recepcion, v.placa, v.marca, v.modelo, c.nombre_razon_social AS cliente,
            r.tipo_atencion, r.fecha_hora, l.nombre AS sede
     FROM recepcion r
     JOIN vehiculo v ON v.id_vehiculo = r.id_vehiculo
     JOIN cliente c  ON c.id_cliente = v.id_cliente
     JOIN local l    ON l.id_local = r.id_local
     ORDER BY r.fecha_hora DESC`
  )
  return filas.map((f) => ({
    id: f.id_recepcion, placa: f.placa, vehiculo: `${f.marca} ${f.modelo}`, cliente: f.cliente,
    tipoAtencion: f.tipo_atencion, fecha: f.fecha_hora, sede: f.sede,
  }))
}

export async function aseguradoras() {
  const filas = await consultar('SELECT id_aseguradora AS id, nombre FROM aseguradora ORDER BY nombre')
  return filas
}
