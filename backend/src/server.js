import app from './app.js'
import { env } from './config/env.js'

app.listen(env.puerto, () => {
  console.log(`API de Germania OT escuchando en http://localhost:${env.puerto}`)
  console.log(`Comprobar: http://localhost:${env.puerto}/api/salud`)
})
