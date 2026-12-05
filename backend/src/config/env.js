import dotenv from 'dotenv'

dotenv.config()

const bool = (valor, porDefecto = false) =>
  valor === undefined ? porDefecto : String(valor).toLowerCase() === 'true'

export const env = {
  puerto: Number(process.env.PORT) || 3000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  jwt: {
    secreto: process.env.JWT_SECRET || 'secreto-solo-para-desarrollo',
    expira: process.env.JWT_EXPIRES || '8h',
  },
  db: {
    servidor: process.env.DB_SERVER || 'localhost',
    puerto: process.env.DB_PORT ? Number(process.env.DB_PORT) : 1433,
    nombre: process.env.DB_NAME || 'germania_ot',
    usuario: process.env.DB_USER,
    clave: process.env.DB_PASSWORD,
    encriptar: bool(process.env.DB_ENCRYPT, false),
    confiarCertificado: bool(process.env.DB_TRUST_CERT, true),
  },
}
