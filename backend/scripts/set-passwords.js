// Asigna una contraseña (por defecto 1234) a los usuarios de prueba del script SQL.
// Uso:  npm run passwords            -> contraseña 1234
//       npm run passwords -- miClave -> contraseña miClave
import bcrypt from 'bcryptjs'
import { ejecutar, sql } from '../src/config/db.js'

const clave = process.argv[2] || '1234'
const hash = bcrypt.hashSync(clave, 10)

try {
  const r = await ejecutar(
    `UPDATE usuario SET password_hash = @hash
     WHERE password_hash IN ('HASH_DE_PRUEBA', 'REEMPLAZAR_POR_HASH_BCRYPT')`,
    { hash: [sql.VarChar(255), hash] }
  )
  console.log(`Listo: ${r.rowsAffected[0]} usuario(s) actualizado(s). Contraseña: ${clave}`)
} catch (err) {
  console.error('No se pudo actualizar:', err.message)
  process.exitCode = 1
}
process.exit()
