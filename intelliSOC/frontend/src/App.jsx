import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { SOCProvider } from './context/SOCProvider'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import AlertsPage from './pages/AlertsPage'
import SimulationHub from './components/simulation/SimulationHub'
import AttackDashboard from './components/simulation/AttackDashboard'
import SettingsPage from './pages/SettingsPage'
import './index.css'

function AppLayout() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/simulate" element={<SimulationHub />} />
          <Route path="/simulate/:attackType" element={<AttackDashboard />} />
          <Route path="/simulations" element={<Navigate to="/simulate" replace />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <SOCProvider>
        <AppLayout />
      </SOCProvider>
    </BrowserRouter>
  )
}

export default App