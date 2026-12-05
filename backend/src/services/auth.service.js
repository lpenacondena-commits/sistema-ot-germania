import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { consultar, sql } from '../config/db.js'
import { env } from '../config/env.js'
import { ErrorHttp } from '../utils/respuestas.js'

export async function iniciarSesion(username, clave) {
  const filas = await consultar(
    `SELECT u.id_usuario, u.nombres, u.apellidos, u.username, u.password_hash, u.estado,
            u.id_local, r.nombre AS rol, l.nombre AS [local]
     FROM usuario u
     JOIN rol r   ON r.id_rol = u.id_rol
     JOIN local l ON l.id_local = u.id_local
     WHERE u.username = @username`,
    { username: [sql.VarChar(30), username] }
  )
  const u = filas[0]
  const invalido = new ErrorHttp(401, 'Usuario o contraseña incorrectos')
  if (!u) throw invalido

  let coincide = false
  try {
    coincide = await bcrypt.compare(clave, u.password_hash)
  } catch {
    coincide = false // el hash guardado no es un bcrypt válido
  }
  if (!coincide) throw invalido
  if (u.estado !== 'Activo') throw new ErrorHttp(403, 'Tu cuenta está inactiva, comunícate con el administrador')

  const nombre = `${u.nombres} ${u.apellidos}`
  const token = jwt.sign(
    { id: u.id_usuario, username: u.username, nombre, rol: u.rol, idLocal: u.id_local, local: u.local },
    env.jwt.secreto,
    { expiresIn: env.jwt.expira }
  )

  return { token, usuario: u.username, nombre, rol: u.rol, local: u.local, idLocal: u.id_local }
}
