import { useEffect, useState } from 'react'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { ajustarStock, crearRepuesto, listarRepuestos } from '../services/repuestos.service.js'
import { formatearMoneda } from '../utils/formato.js'
import { STOCK_BAJO } from '../utils/constantes.js'

const VACIO = { codigo: '', descripcion: '', marca: '', stock: '0', precio: '' }

export default function Repuestos() {
  const [repuestos, setRepuestos] = useState([])
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState(VACIO)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0) // sirve para volver a cargar la lista

  useEffect(() => {
    const espera = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(espera)
  }, [texto])

  useEffect(() => {
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const lista = await listarRepuestos(busqueda)
        if (activo) setRepuestos([...lista])
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [busqueda, version])

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setAviso('')
    if (!form.codigo.trim() || !form.descripcion.trim()) return setError('El código y la descripción son obligatorios')
    if (form.precio === '' || Number(form.precio) < 0) return setError('Escribe un precio válido')
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) return setError('El stock debe ser un entero mayor o igual a 0')

    setOcupado(true)
    try {
      await crearRepuesto(form)
      setAviso(`Repuesto ${form.codigo.trim().toUpperCase()} registrado`)
      setForm(VACIO)
      setMostrarForm(false)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function sumar(r, cantidad) {
    setError('')
    setAviso('')
    try {
      await ajustarStock(r.id, cantidad)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <Topbar titulo="Repuestos">
        <button className="btn" onClick={() => setMostrarForm(!mostrarForm)}>
          {mostrarForm ? 'Cerrar' : '+ Nuevo repuesto'}
        </button>
      </Topbar>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Repuestos</h1>
            <p className="page-subtitle">Catálogo del almacén y control de stock (CU07).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}
        {aviso && <div className="alerta alerta-ok">{aviso}</div>}

        {mostrarForm && (
          <form noValidate className="form-card" onSubmit={guardar}>
            <h2>Nuevo repuesto</h2>
            <div className="form-grid">
              <div className="campo-form">
                <label>Código</label>
                <input name="codigo" value={form.codigo} onChange={cambiar} placeholder="PAR-0002" />
              </div>
              <div className="campo-form">
                <label>Descripción</label>
                <input name="descripcion" value={form.descripcion} onChange={cambiar} />
              </div>
              <div className="campo-form">
                <label>Marca compatible (opcional)</label>
                <input name="marca" value={form.marca} onChange={cambiar} />
              </div>
              <div className="campo-form">
                <label>Stock inicial</label>
                <input name="stock" type="number" min="0" value={form.stock} onChange={cambiar} />
              </div>
              <div className="campo-form">
                <label>Precio unitario (S/)</label>
                <input name="precio" type="number" min="0" step="0.01" value={form.precio} onChange={cambiar} />
              </div>
            </div>
            <div className="form-acciones">
              <button type="button" className="btn-secundario" onClick={() => setMostrarForm(false)}>Cancelar</button>
              <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : 'Guardar repuesto'}</button>
            </div>
          </form>
        )}

        <section className="table-card">
          <div className="table-header">
            <div className="buscador-tabla">
              <input type="text" placeholder="Buscar por código o descripción" value={texto} onChange={(e) => setTexto(e.target.value)} />
            </div>
            <span className="results-count">{repuestos.length} repuesto(s)</span>
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr><th>CÓDIGO</th><th>DESCRIPCIÓN</th><th>MARCA</th><th>PRECIO</th><th>STOCK</th><th>AJUSTAR STOCK</th></tr>
              </thead>
              <tbody>
                {repuestos.map((r) => (
                  <tr key={r.id}>
                    <td className="ot-code">{r.codigo}</td>
                    <td>{r.descripcion}</td>
                    <td>{r.marca ?? '—'}</td>
                    <td>{formatearMoneda(r.precio)}</td>
                    <td>
                      <span className={`stock-pill ${r.stock <= STOCK_BAJO ? 'stock-bajo' : 'stock-ok'}`}>
                        {r.stock} {r.stock <= STOCK_BAJO && '· bajo'}
                      </span>
                    </td>
                    <td>
                      <div className="ajuste-stock">
                        <button className="btn-action" onClick={() => sumar(r, -1)} title="Restar 1">−</button>
                        <button className="btn-action" onClick={() => sumar(r, 1)} title="Sumar 1">+</button>
                        <button className="btn-action" onClick={() => sumar(r, 5)} title="Sumar 5">+5</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!repuestos.length && (
                  <tr><td colSpan="6" className="sin-datos">{cargando ? 'Cargando repuestos...' : 'No hay repuestos que coincidan.'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  )
}
