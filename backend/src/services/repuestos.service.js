import { consultar, ejecutar, sql } from '../config/db.js'
import { ErrorHttp } from '../utils/respuestas.js'

const aRepuesto = (f) => ({
  id: f.id_repuesto, codigo: f.codigo, descripcion: f.descripcion,
  marca: f.marca_compatible, stock: f.stock, precio: Number(f.precio_unitario),
})

export async function listar(q) {
  const filas = await consultar(
    `SELECT id_repuesto, codigo, descripcion, marca_compatible, stock, precio_unitario
     FROM repuesto
     WHERE @like IS NULL OR codigo LIKE @like OR descripcion LIKE @like
     ORDER BY descripcion`,
    { like: [sql.NVarChar(120), q ? `%${q}%` : null] }
  )
  return filas.map(aRepuesto)
}

export async function crear(d) {
  const stock = Number(d.stock ?? 0)
  const precio = Number(d.precio)
  if (!d.codigo?.trim() || !d.descripcion?.trim()) throw new ErrorHttp(400, 'El código y la descripción son obligatorios')
  if (!Number.isInteger(stock) || stock < 0) throw new ErrorHttp(400, 'El stock debe ser un entero mayor o igual a 0')
  if (!Number.isFinite(precio) || precio < 0) throw new ErrorHttp(400, 'El precio debe ser un número mayor o igual a 0')

  const filas = await consultar(
    `INSERT INTO repuesto (codigo, descripcion, marca_compatible, stock, precio_unitario)
     OUTPUT INSERTED.id_repuesto, INSERTED.codigo, INSERTED.descripcion, INSERTED.marca_compatible,
            INSERTED.stock, INSERTED.precio_unitario
     VALUES (@codigo, @descripcion, @marca, @stock, @precio)`,
    {
      codigo: [sql.VarChar(30), d.codigo.trim().toUpperCase()],
      descripcion: [sql.NVarChar(120), d.descripcion.trim()],
      marca: [sql.NVarChar(40), d.marca?.trim() || null],
      stock: [sql.Int, stock],
      precio: [sql.Decimal(10, 2), precio],
    }
  )
  return aRepuesto(filas[0])
}

// Suma (o resta, si es negativa) unidades al stock
export async function ajustarStock(id, cantidad) {
  const n = Number(cantidad)
  if (!Number.isInteger(n) || n === 0) throw new ErrorHttp(400, 'La cantidad debe ser un entero distinto de 0')

  const r = await ejecutar(
    `UPDATE repuesto SET stock = stock + @n WHERE id_repuesto = @id AND stock + @n >= 0`,
    { id: [sql.Int, id], n: [sql.Int, n] }
  )
  if (r.rowsAffected[0] === 0) throw new ErrorHttp(400, 'El repuesto no existe o el stock quedaría negativo')

  const [fila] = await consultar(
    `SELECT id_repuesto, codigo, descripcion, marca_compatible, stock, precio_unitario FROM repuesto WHERE id_repuesto = @id`,
    { id: [sql.Int, id] }
  )
  return aRepuesto(fila)
}
