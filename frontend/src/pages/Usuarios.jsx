import { useEffect, useState } from 'react'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import useAuth from '../hooks/useAuth.js'
import {
  actualizarUsuario, cambiarEstadoUsuario, crearUsuario, listarUsuarios, obtenerCatalogos, restablecerClave,
} from '../services/usuarios.service.js'

const VACIO = { nombres: '', apellidos: '', dni: '', correo: '', usuario: '', clave: '', id_rol: '', id_local: '' }
const FILTROS_ESTADO = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'Activo', texto: 'Activos' },
  { valor: 'Inactivo', texto: 'Inactivos' },
]

export default function Usuarios() {
  const { usuario: yo } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [catalogos, setCatalogos] = useState({ roles: [], locales: [] })
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [rol, setRol] = useState('')
  const [estado, setEstado] = useState('todos')
  const [formulario, setFormulario] = useState(null) // null | { modo: 'crear' } | { modo: 'editar', id }
  const [form, setForm] = useState(VACIO)
  const [reinicio, setReinicio] = useState(null) // { id, nombre, clave }
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)

  const esAdmin = yo?.rol === 'Administrador'

  useEffect(() => {
    const espera = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(espera)
  }, [texto])

  useEffect(() => {
    if (!esAdmin) return
    obtenerCatalogos().then(setCatalogos).catch((e) => setError(e.message))
  }, [esAdmin])

  useEffect(() => {
    if (!esAdmin) return undefined
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const lista = await listarUsuarios({ q: busqueda, rol, estado })
        if (activo) setUsuarios([...lista])
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [busqueda, rol, estado, version, esAdmin])

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const limpiar = () => { setError(''); setAviso('') }

  function abrirCrear() {
    limpiar(); setReinicio(null); setForm(VACIO); setFormulario({ modo: 'crear' })
  }
  function abrirEditar(u) {
    limpiar(); setReinicio(null)
    setForm({ ...VACIO, nombres: u.nombres, apellidos: u.apellidos, dni: u.dni, correo: u.correo, usuario: u.usuario, id_rol: String(u.idRol), id_local: String(u.idLocal) })
    setFormulario({ modo: 'editar', id: u.id })
  }

  function validar() {
    if (!form.nombres.trim()) return 'Los nombres son obligatorios'
    if (!form.apellidos.trim()) return 'Los apellidos son obligatorios'
    if (!/^\d{8}$/.test(form.dni.trim())) return 'El DNI debe tener 8 dígitos'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) return 'El correo no es válido'
    if (!form.id_rol) return 'Selecciona un rol'
    if (!form.id_local) return 'Selecciona una sede'
    if (formulario.modo === 'crear') {
      if (!/^[A-Za-z0-9._-]{3,30}$/.test(form.usuario.trim())) return 'El usuario debe tener de 3 a 30 caracteres (letras, números, punto, guion o guion bajo)'
      if (form.clave.length < 6) return 'La contraseña debe tener al menos 6 caracteres'
    }
    return ''
  }

  async function guardar(e) {
    e.preventDefault()
    limpiar()
    const problema = validar()
    if (problema) return setError(problema)

    const datos = {
      nombres: form.nombres.trim(), apellidos: form.apellidos.trim(), dni: form.dni.trim(), correo: form.correo.trim(),
      id_rol: Number(form.id_rol), id_local: Number(form.id_local),
    }
    setOcupado(true)
    try {
      if (formulario.modo === 'crear') {
        await crearUsuario({ ...datos, usuario: form.usuario.trim(), clave: form.clave })
        setAviso(`Usuario ${form.usuario.trim()} creado`)
      } else {
        await actualizarUsuario(formulario.id, datos)
        setAviso('Usuario actualizado')
      }
      setFormulario(null)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function guardarClave(e) {
    e.preventDefault()
    limpiar()
    if (reinicio.clave.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    setOcupado(true)
    try {
      await restablecerClave(reinicio.id, reinicio.clave)
      setAviso(`Contraseña de ${reinicio.nombre} restablecida`)
      setReinicio(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function alternar(u) {
    limpiar()
    const nuevo = u.estado === 'Activo' ? 'Inactivo' : 'Activo'
    try {
      await cambiarEstadoUsuario(u.id, nuevo)
      setAviso(`${u.nombre} ahora está ${nuevo.toLowerCase()}`)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  if (!esAdmin) {
    return (
      <>
        <Topbar titulo="Usuarios" />
        <div className="content-body">
          <div className="alerta alerta-error">Solo el administrador puede gestionar usuarios.</div>
        </div>
      </>
    )
  }

  return (
    <>
      <Topbar titulo="Usuarios">
        <button className="btn" onClick={() => (formulario ? setFormulario(null) : abrirCrear())}>
          {formulario ? 'Cerrar' : '+ Nuevo usuario'}
        </button>
      </Topbar>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Usuarios</h1>
            <p className="page-subtitle">Administra las cuentas y los roles del sistema (CU10).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}
        {aviso && <div className="alerta alerta-ok">{aviso}</div>}

        {formulario && (
          <form noValidate className="form-card" onSubmit={guardar}>
            <h2>{formulario.modo === 'crear' ? 'Nuevo usuario' : `Editar a ${form.usuario}`}</h2>
            <div className="form-grid">
              <div className="campo-form"><label>Nombres</label><input name="nombres" value={form.nombres} onChange={cambiar} /></div>
              <div className="campo-form"><label>Apellidos</label><input name="apellidos" value={form.apellidos} onChange={cambiar} /></div>
              <div className="campo-form"><label>DNI</label><input name="dni" inputMode="numeric" maxLength={8} value={form.dni} onChange={cambiar} /></div>
              <div className="campo-form"><label>Correo</label><input name="correo" type="email" value={form.correo} onChange={cambiar} /></div>
              {formulario.modo === 'crear' && (
                <>
                  <div className="campo-form"><label>Usuario</label><input name="usuario" value={form.usuario} onChange={cambiar} autoComplete="off" /></div>
                  <div className="campo-form"><label>Contraseña (mínimo 6 caracteres)</label><input name="clave" type="password" value={form.clave} onChange={cambiar} autoComplete="new-password" /></div>
                </>
              )}
              <div className="campo-form">
                <label>Rol</label>
                <select name="id_rol" value={form.id_rol} onChange={cambiar}>
                  <option value="">Selecciona...</option>
                  {catalogos.roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                </select>
              </div>
              <div className="campo-form">
                <label>Sede</label>
                <select name="id_local" value={form.id_local} onChange={cambiar}>
                  <option value="">Selecciona...</option>
                  {catalogos.locales.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                </select>
              </div>
            </div>
            <div className="form-acciones">
              <button type="button" className="btn-secundario" onClick={() => setFormulario(null)}>Cancelar</button>
              <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : 'Guardar usuario'}</button>
            </div>
          </form>
        )}

        {reinicio && (
          <form noValidate className="form-card" onSubmit={guardarClave}>
            <h2>Restablecer la contraseña de {reinicio.nombre}</h2>
            <div className="form-grid">
              <div className="campo-form">
                <label>Nueva contraseña (mínimo 6 caracteres)</label>
                <input type="password" value={reinicio.clave} onChange={(e) => setReinicio({ ...reinicio, clave: e.target.value })} autoComplete="new-password" />
              </div>
            </div>
            <div className="form-acciones">
              <button type="button" className="btn-secundario" onClick={() => setReinicio(null)}>Cancelar</button>
              <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : 'Guardar contraseña'}</button>
            </div>
          </form>
        )}

        <section className="table-card">
          <div className="table-header">
            <div className="filtros-tabla">
              <div className="buscador-tabla">
                <input type="text" placeholder="Buscar por usuario, nombre o DNI" value={texto} onChange={(e) => setTexto(e.target.value)} />
              </div>
              <select value={rol} onChange={(e) => setRol(e.target.value)} aria-label="Filtrar por rol">
                <option value="">Rol: todos</option>
                {catalogos.roles.map((r) => <option key={r.id} value={r.nombre}>{r.nombre}</option>)}
              </select>
              <div className="filter-tabs">
                {FILTROS_ESTADO.map((f) => (
                  <button key={f.valor} className={`tab ${estado === f.valor ? 'active' : ''}`} onClick={() => setEstado(f.valor)}>{f.texto}</button>
                ))}
              </div>
            </div>
            <span className="results-count">{usuarios.length} usuario(s)</span>
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr><th>USUARIO</th><th>NOMBRE</th><th>ROL</th><th>SEDE</th><th>ESTADO</th><th>ACCIONES</th></tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td className="ot-code">{u.usuario}</td>
                    <td>{u.nombre}<div className="texto-apagado">{u.correo}</div></td>
                    <td><span className="badge badge-blue">{u.rol}</span></td>
                    <td><span className="sede-badge">{u.sede.replace('Germania ', '')}</span></td>
                    <td><span className={`status-pill ${u.estado === 'Activo' ? 'status-entregada' : 'status-emitida'}`}>● {u.estado}</span></td>
                    <td>
                      <div className="acciones-fila">
                        <button className="btn-action" title="Editar" onClick={() => abrirEditar(u)}>✏️</button>
                        <button className="btn-action" title="Restablecer contraseña" onClick={() => { limpiar(); setFormulario(null); setReinicio({ id: u.id, nombre: u.nombre, clave: '' }) }}>🔑</button>
                        <button
                          className="btn-action"
                          title={u.usuario === yo.usuario ? 'No puedes desactivar tu propia cuenta' : u.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                          disabled={u.usuario === yo.usuario}
                          onClick={() => alternar(u)}
                        >
                          {u.estado === 'Activo' ? '🚫' : '✅'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!usuarios.length && (
                  <tr><td colSpan="6" className="sin-datos">{cargando ? 'Cargando usuarios...' : 'No hay usuarios que coincidan.'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  )
}
