import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { buscarVehiculo, registrarVehiculo } from '../services/vehiculos.service.js'
import { crearRecepcion, listarAseguradoras } from '../services/recepciones.service.js'
import { COMBUSTIBLES, TIPOS_ATENCION, TIPOS_DOCUMENTO } from '../utils/constantes.js'

const INGRESO_VACIO = {
  kilometraje: '',
  nivel_combustible: '1/2',
  motivo_ingreso: '',
  tipo_atencion: 'Particular',
  id_aseguradora: '',
  nro_siniestro: '',
  observaciones: '',
}

const NUEVO_VACIO = {
  tipo_cliente: 'Particular',
  nombre_razon_social: '',
  tipo_documento: 'DNI',
  nro_documento: '',
  telefono: '',
  placa: '',
  marca: '',
  modelo: '',
  anio: '',
  color: '',
}

export default function Recepcion() {
  const navigate = useNavigate()

  const [placa, setPlaca] = useState('')
  const [vehiculo, setVehiculo] = useState(null)
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [nuevo, setNuevo] = useState(NUEVO_VACIO)
  const [ingreso, setIngreso] = useState(INGRESO_VACIO)
  const [aseguradoras, setAseguradoras] = useState([])
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [creada, setCreada] = useState(null)

  useEffect(() => {
    listarAseguradoras().then(setAseguradoras).catch(() => {})
  }, [])

  const cambiarNuevo = (e) => setNuevo({ ...nuevo, [e.target.name]: e.target.value })
  const cambiarIngreso = (e) => setIngreso({ ...ingreso, [e.target.name]: e.target.value })

  async function buscar(e) {
    e.preventDefault()
    setError('')
    if (!placa.trim()) return setError('Escribe la placa del vehículo')

    setOcupado(true)
    try {
      const encontrado = await buscarVehiculo(placa)
      setVehiculo(encontrado)
      setNoEncontrado(!encontrado)
      if (!encontrado) setNuevo({ ...NUEVO_VACIO, placa: placa.trim().toUpperCase() })
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function registrarNuevo(e) {
    e.preventDefault()
    setError('')
    if (!nuevo.nombre_razon_social.trim() || !nuevo.nro_documento.trim()) {
      return setError('El nombre y el número de documento del cliente son obligatorios')
    }
    if (!nuevo.placa.trim() || !nuevo.marca.trim() || !nuevo.modelo.trim()) {
      return setError('La placa, la marca y el modelo del vehículo son obligatorios')
    }

    setOcupado(true)
    try {
      const { placa: p, marca, modelo, anio, color, ...cliente } = nuevo
      const registrado = await registrarVehiculo({ cliente, vehiculo: { placa: p, marca, modelo, anio, color } })
      setVehiculo(registrado)
      setNoEncontrado(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function enviar(e) {
    e.preventDefault()
    setError('')

    const km = Number(ingreso.kilometraje)
    if (ingreso.kilometraje === '' || !Number.isInteger(km) || km < 0) {
      return setError('El kilometraje debe ser un número entero mayor o igual a 0')
    }
    if (!ingreso.motivo_ingreso.trim()) return setError('Escribe el motivo de ingreso')
    if (ingreso.tipo_atencion === 'Seguro' && (!ingreso.id_aseguradora || !ingreso.nro_siniestro.trim())) {
      return setError('Una atención por seguro requiere la aseguradora y el número de siniestro')
    }

    setOcupado(true)
    try {
      const r = await crearRecepcion({ ...ingreso, id_vehiculo: vehiculo.id, kilometraje: km })
      setCreada(r)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  function otraRecepcion() {
    setPlaca('')
    setVehiculo(null)
    setNoEncontrado(false)
    setIngreso(INGRESO_VACIO)
    setNuevo(NUEVO_VACIO)
    setCreada(null)
    setError('')
  }

  // ---------- Recepción registrada ----------
  if (creada) {
    return (
      <>
        <Topbar titulo="Recepción de vehículos" />
        <div className="content-body">
          <div className="form-card exito">
            <i className="bi bi-check-circle-fill"></i>
            <h2>Recepción registrada</h2>
            <p>
              El vehículo <strong>{vehiculo.placa}</strong> ({vehiculo.marca} {vehiculo.modelo}) ingresó al taller.
              N° de recepción: <strong>{creada.id}</strong>.
            </p>
            <p className="ayuda">Siguiente paso: el técnico de diagnóstico registra el checklist del vehículo.</p>
            <div className="form-acciones">
              <button className="btn-secundario" onClick={() => navigate('/diagnostico')}>Ir a diagnóstico</button>
              <button className="btn" onClick={otraRecepcion}>Registrar otra recepción</button>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Topbar titulo="Recepción de vehículos" />

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Nueva recepción</h1>
            <p className="page-subtitle">Registra el ingreso de un vehículo al taller (CU02).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}

        {/* Paso 1: buscar el vehículo */}
        <section className="form-card">
          <h2><span className="paso">1</span> Buscar el vehículo</h2>
          <form noValidate className="buscar-placa" onSubmit={buscar}>
            <input
              type="text"
              placeholder="Placa (ej. ABC-123)"
              value={placa}
              onChange={(e) => setPlaca(e.target.value.toUpperCase())}
              disabled={ocupado || (vehiculo && !noEncontrado)}
            />
            {vehiculo && !noEncontrado ? (
              <button type="button" className="btn-secundario" onClick={otraRecepcion}>Cambiar</button>
            ) : (
              <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Buscando...' : 'Buscar'}</button>
            )}
          </form>

          {vehiculo && !noEncontrado && (
            <div className="vehiculo-card">
              <div className="dato"><span>Vehículo</span><strong>{vehiculo.marca} {vehiculo.modelo} {vehiculo.anio ?? ''}</strong></div>
              <div className="dato"><span>Placa</span><strong>{vehiculo.placa}</strong></div>
              <div className="dato"><span>Cliente</span><strong>{vehiculo.cliente.nombre}</strong></div>
              <div className="dato"><span>Documento</span><strong>{vehiculo.cliente.tipoDocumento} {vehiculo.cliente.nroDocumento}</strong></div>
              <div className="dato"><span>Teléfono</span><strong>{vehiculo.cliente.telefono ?? '—'}</strong></div>
            </div>
          )}
        </section>

        {/* Si no existe: registrar cliente y vehículo */}
        {noEncontrado && (
          <form noValidate className="form-card" onSubmit={registrarNuevo}>
            <h2>Vehículo no registrado: completa los datos del cliente y del vehículo</h2>

            <h3 className="subtitulo-form">Cliente</h3>
            <div className="form-grid">
              <div className="campo-form">
                <label>Tipo de cliente</label>
                <select name="tipo_cliente" value={nuevo.tipo_cliente} onChange={cambiarNuevo}>
                  <option>Particular</option>
                  <option>Corporativo</option>
                </select>
              </div>
              <div className="campo-form">
                <label>Nombre o razón social</label>
                <input name="nombre_razon_social" value={nuevo.nombre_razon_social} onChange={cambiarNuevo} />
              </div>
              <div className="campo-form">
                <label>Tipo de documento</label>
                <select name="tipo_documento" value={nuevo.tipo_documento} onChange={cambiarNuevo}>
                  {TIPOS_DOCUMENTO.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="campo-form">
                <label>N° de documento</label>
                <input name="nro_documento" value={nuevo.nro_documento} onChange={cambiarNuevo} />
              </div>
              <div className="campo-form">
                <label>Teléfono</label>
                <input name="telefono" value={nuevo.telefono} onChange={cambiarNuevo} />
              </div>
            </div>

            <h3 className="subtitulo-form">Vehículo</h3>
            <div className="form-grid">
              <div className="campo-form">
                <label>Placa</label>
                <input name="placa" value={nuevo.placa} onChange={cambiarNuevo} />
              </div>
              <div className="campo-form">
                <label>Marca</label>
                <input name="marca" value={nuevo.marca} onChange={cambiarNuevo} />
              </div>
              <div className="campo-form">
                <label>Modelo</label>
                <input name="modelo" value={nuevo.modelo} onChange={cambiarNuevo} />
              </div>
              <div className="campo-form">
                <label>Año</label>
                <input name="anio" type="number" value={nuevo.anio} onChange={cambiarNuevo} />
              </div>
              <div className="campo-form">
                <label>Color</label>
                <input name="color" value={nuevo.color} onChange={cambiarNuevo} />
              </div>
            </div>

            <div className="form-acciones">
              <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : 'Registrar cliente y vehículo'}</button>
            </div>
          </form>
        )}

        {/* Paso 2: datos del ingreso */}
        {vehiculo && !noEncontrado && (
          <form noValidate className="form-card" onSubmit={enviar}>
            <h2><span className="paso">2</span> Datos del ingreso</h2>

            <div className="form-grid">
              <div className="campo-form">
                <label>Kilometraje</label>
                <input name="kilometraje" type="number" min="0" value={ingreso.kilometraje} onChange={cambiarIngreso} />
              </div>
              <div className="campo-form">
                <label>Nivel de combustible</label>
                <select name="nivel_combustible" value={ingreso.nivel_combustible} onChange={cambiarIngreso}>
                  {COMBUSTIBLES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="campo-form">
                <label>Tipo de atención</label>
                <select name="tipo_atencion" value={ingreso.tipo_atencion} onChange={cambiarIngreso}>
                  {TIPOS_ATENCION.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>

              {ingreso.tipo_atencion === 'Seguro' && (
                <>
                  <div className="campo-form">
                    <label>Aseguradora</label>
                    <select name="id_aseguradora" value={ingreso.id_aseguradora} onChange={cambiarIngreso}>
                      <option value="">Selecciona...</option>
                      {aseguradoras.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                    </select>
                  </div>
                  <div className="campo-form">
                    <label>N° de siniestro</label>
                    <input name="nro_siniestro" value={ingreso.nro_siniestro} onChange={cambiarIngreso} />
                  </div>
                </>
              )}
            </div>

            <div className="campo-form completo">
              <label>Motivo de ingreso</label>
              <textarea name="motivo_ingreso" rows="3" value={ingreso.motivo_ingreso} onChange={cambiarIngreso} />
            </div>
            <div className="campo-form completo">
              <label>Observaciones (opcional)</label>
              <textarea name="observaciones" rows="2" value={ingreso.observaciones} onChange={cambiarIngreso} />
            </div>

            <div className="form-acciones">
              <button type="button" className="btn-secundario" onClick={() => navigate('/dashboard')}>Cancelar</button>
              <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : 'Registrar recepción'}</button>
            </div>
          </form>
        )}
      </div>
    </>
  )
}
