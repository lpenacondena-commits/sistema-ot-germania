import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import routes from './routes/index.js'
import { noEncontrado, manejarErrores } from './middlewares/error.middleware.js'

const app = express()

app.use(cors({ origin: env.frontendUrl }))
app.use(express.json())

app.get('/api/salud', (req, res) => res.json({ ok: true, servicio: 'germania-ot-api' }))
app.use('/api', routes)

app.use(noEncontrado)
app.use(manejarErrores)

export default app
