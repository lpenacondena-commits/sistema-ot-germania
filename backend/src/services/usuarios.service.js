import bcrypt from 'bcryptjs'
import { consultar, sql } from '../config/db.js'
import { ErrorHttp } from '../utils/respuestas.js'

const ESTADOS_USUARIO = ['Activo', 'Inactivo']
const LARGO_MINIMO_CLAVE = 6

const aUsuario = (f) => ({
  id: f.id_usuario,
  usuario: f.username,
  nombre: `${f.nombres} ${f.apellidos}`,
  nombres: f.nombres,
  apellidos: f.apellidos,
  dni: f.dni,
  correo: f.correo,
  idRol: f.id_rol,
  rol: f.rol,
  idLocal: f.id_local,
  sede: f.sede,
  estado: f.estado,
})

const SELECT_USUARIO = `
  SELECT u.id_usuario, u.username, u.nombres, u.apellidos, u.dni, u.correo, u.estado,
         u.id_rol, r.nombre AS rol, u.id_local, l.nombre AS sede
  FROM usuario u
  JOIN rol r   ON r.id_rol = u.id_rol
  JOIN local l ON l.id_local = u.id_local`

export async function listar({ q, rol, estado }) {
  if (estado && estado !== 'todos' && !ESTADOS_USUARIO.includes(estado)) throw new ErrorHttp(400, 'Estado no válido')
  const filas = await consultar(
    `${SELECT_USUARIO}
     WHERE (@like IS NULL OR u.username LIKE @like OR u.nombres LIKE @like OR u.apellidos LIKE @like OR u.dni LIKE @like)
       AND (@rol IS NULL OR r.nombre = @rol)
       AND (@estado IS NULL OR u.estado = @estado)
     ORDER BY u.nombres, u.apellidos`,
    {
      like: [sql.NVarChar(120), q ? `%${q}%` : null],
      rol: [sql.NVarChar(40), rol && rol !== 'todos' ? rol : null],
      estado: [sql.NVarChar(10), estado && estado !== 'todos' ? estado : null],
    }
  )
  return filas.map(aUsuario)
}

// Roles y locales para llenar los desplegables del formulario
export async function catalogos() {
  const roles = await consultar('SELECT id_rol AS id, nombre FROM rol ORDER BY id_rol')
  const locales = await consultar('SELECT id_local AS id, nombre FROM local ORDER BY nombre')
  return { roles, locales }
}

function validarDatos(d, { conClave }) {
  const nombres = d.nombres?.trim()
  const apellidos = d.apellidos?.trim()
  const dni = String(d.dni ?? '').trim()
  const correo = d.correo?.trim()
  const idRol = Number(d.id_rol)
  const idLocal = Number(d.id_local)

  if (!nombres) throw new ErrorHttp(400, 'Los nombres son obligatorios')
  if (!apellidos) throw new ErrorHttp(400, 'Los apellidos son obligatorios')
  if (!/^\d{8}$/.test(dni)) throw new ErrorHttp(400, 'El DNI debe tener 8 dígitos')
  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new ErrorHttp(400, 'El correo no es válido')
  if (!Number.isInteger(idRol) || idRol <= 0) throw new ErrorHttp(400, 'Selecciona un rol')
  if (!Number.isInteger(idLocal) || idLocal <= 0) throw new ErrorHttp(400, 'Selecciona una sede')

  const resultado = { nombres, apellidos, dni, correo, idRol, idLocal }
  if (conClave) {
    const username = d.usuario?.trim()
    if (!username || !/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
      throw new ErrorHttp(400, 'El usuario debe tener de 3 a 30 caracteres (letras, números, punto, guion o guion bajo)')
    }
    validarClave(d.clave)
    resultado.username = username
  }
  return resultado
}

function validarClave(clave) {
  if (typeof clave !== 'string' || clave.length < LARGO_MINIMO_CLAVE) {
    throw new ErrorHttp(400, `La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres`)
  }
}

async function obtener(id) {
  const [fila] = await consultar(`${SELECT_USUARIO} WHERE u.id_usuario = @id`, { id: [sql.Int, id] })
  if (!fila) throw new ErrorHttp(404, 'El usuario no existe')
  return aUsuario(fila)
}

export async function crear(datos) {
  const u = validarDatos(datos, { conClave: true })
  const hash = await bcrypt.hash(datos.clave, 10)
  const [fila] = await consultar(
    `INSERT INTO usuario (id_rol, id_local, nombres, apellidos, dni, correo, username, password_hash)
     OUTPUT INSERTED.id_usuario
     VALUES (@rol, @local, @nombres, @apellidos, @dni, @correo, @username, @hash)`,
    {
      rol: [sql.Int, u.idRol], local: [sql.Int, u.idLocal],
      nombres: [sql.NVarChar(60), u.nombres], apellidos: [sql.NVarChar(60), u.apellidos],
      dni: [sql.Char(8), u.dni], correo: [sql.VarChar(80), u.correo],
      username: [sql.VarChar(30), u.username], hash: [sql.VarChar(255), hash],
    }
  )
  return obtener(fila.id_usuario)
}

// No cambia el usuario (username) ni la contraseña
export async function actualizar(id, datos, quien) {
  const u = validarDatos(datos, { conClave: false })
  const actual = await obtener(id)
  if (quien.id === id && actual.idRol !== u.idRol) throw new ErrorHttp(400, 'No puedes cambiar tu propio rol')

  await consultar(
    `UPDATE usuario
     SET nombres = @nombres, apellidos = @apellidos, dni = @dni, correo = @correo, id_rol = @rol, id_local = @local
     WHERE id_usuario = @id`,
    {
      id: [sql.Int, id], rol: [sql.Int, u.idRol], local: [sql.Int, u.idLocal],
      nombres: [sql.NVarChar(60), u.nombres], apellidos: [sql.NVarChar(60), u.apellidos],
      dni: [sql.Char(8), u.dni], correo: [sql.VarChar(80), u.correo],
    }
  )
  return obtener(id)
}

export async function restablecerClave(id, { clave }) {
  validarClave(clave)
  await obtener(id)
  const hash = await bcrypt.hash(clave, 10)
  await consultar('UPDATE usuario SET password_hash = @hash WHERE id_usuario = @id', {
    id: [sql.Int, id], hash: [sql.VarChar(255), hash],
  })
  return { id }
}

export async function cambiarEstado(id, { estado }, quien) {
  if (!ESTADOS_USUARIO.includes(estado)) throw new ErrorHttp(400, 'El estado debe ser Activo o Inactivo')
  if (quien.id === id && estado === 'Inactivo') throw new ErrorHttp(400, 'No puedes desactivar tu propia cuenta')
  await obtener(id)
  await consultar('UPDATE usuario SET estado = @estado WHERE id_usuario = @id', {
    id: [sql.Int, id], estado: [sql.NVarChar(10), estado],
  })
  return obtener(id)
}
