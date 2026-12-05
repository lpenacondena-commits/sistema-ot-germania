import { Routes, Route, Navigate } from 'react-router-dom'
import Login from '../pages/Login.jsx'
import Dashboard from '../pages/Dashboard.jsx'
import Ordenes from '../pages/Ordenes.jsx'
import OrdenDetalle from '../pages/OrdenDetalle.jsx'
import Recepcion from '../pages/Recepcion.jsx'
import Repuestos from '../pages/Repuestos.jsx'
import Diagnostico from '../pages/Diagnostico.jsx'
import Aprobaciones from '../pages/Aprobaciones.jsx'
import Reportes from '../pages/Reportes.jsx'
import Usuarios from '../pages/Usuarios.jsx'
import Avances from '../pages/Avances.jsx'
import Entrega from '../pages/Entrega.jsx'
import GenerarOT from '../pages/GenerarOT.jsx'
import RutaPrivada from './RutaPrivada.jsx'
import MainLayout from '../components/layout/MainLayout.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RutaPrivada />}>
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/recepcion" element={<Recepcion />} />
          <Route path="/diagnostico" element={<Diagnostico />} />
          <Route path="/generar-ot" element={<GenerarOT />} />
          <Route path="/ordenes" element={<Ordenes />} />
          <Route path="/ordenes/:id" element={<OrdenDetalle />} />
          <Route path="/avances" element={<Avances />} />
          <Route path="/entrega" element={<Entrega />} />
          <Route path="/repuestos" element={<Repuestos />} />
          <Route path="/aseguradoras" element={<Aprobaciones />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/usuarios" element={<Usuarios />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
