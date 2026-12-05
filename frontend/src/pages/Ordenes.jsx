import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import FiltrosEstado from '../components/ordenes/FiltrosEstado.jsx'
import TablaOrdenes from '../components/ordenes/TablaOrdenes.jsx'
import Paginacion from '../components/ordenes/Paginacion.jsx'
import { listarOrdenes } from '../services/ordenes.service.js'

const POR_PAGINA = 8

export default function Ordenes() {
  const navigate = useNavigate()
  const [filtro, setFiltro] = useState('todos')
  const [pagina, setPagina] = useState(1)
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [ordenes, setOrdenes] = useState([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const espera = setTimeout(() => {
      setBusqueda(texto.trim())
      setPagina(1)
    }, 350)
    return () => clearTimeout(espera)
  }, [texto])

  useEffect(() => {
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const r = await listarOrdenes({ estado: filtro, q: busqueda, pagina, porPagina: POR_PAGINA })
        if (!activo) return
        setOrdenes(r.datos)
        setTotal(r.total)
        setError('')
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [filtro, busqueda, pagina])

  return (
    <>
      <Topbar titulo="Órdenes de trabajo">
        <button className="btn-secundario" onClick={() => navigate('/generar-ot')}>Generar OT</button>
        <button className="btn btn-primary" onClick={() => navigate('/recepcion')}>+ Nueva recepción</button>
      </Topbar>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Órdenes de trabajo</h1>
            <p className="page-subtitle">Consulta el estado de cada vehículo desde cualquier sede.</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}

        <section className="table-card">
          <div className="table-header">
            <div className="buscador-tabla">
              <input
                type="text"
                placeholder="Buscar por placa, N° de OT o cliente"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </div>
            <FiltrosEstado filtro={filtro} onCambiar={(f) => { setFiltro(f); setPagina(1) }} />
          </div>

          <TablaOrdenes ordenes={ordenes} cargando={cargando} onVer={(o) => navigate(`/ordenes/${o.id}`)} />

          <Paginacion pagina={pagina} total={total} porPagina={POR_PAGINA} mostrando={ordenes.length} onCambiar={setPagina} />
        </section>
      </div>
    </>
  )
}
