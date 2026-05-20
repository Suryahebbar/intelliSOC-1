import { NavLink } from 'react-router-dom'
import { useSOC } from "../../context/useSOC";

const navItems = [
  { path: '/',          icon: '📊', label: 'Dashboard' },
  { path: '/logs',      icon: '📜', label: 'Log Explorer' },
  { path: '/alerts',    icon: '🚨', label: 'Alerts' },
  { path: '/incidents', icon: '🔗', label: 'Incidents' },
  { path: '/simulate',  icon: '🔬', label: 'Simulation Lab' },
]

function Sidebar() {
  const { alerts, incidents, simStatus } = useSOC()
  const realAlerts = alerts.filter(a => !a.is_false_positive)

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-icon">🛡️</span>
        <span className="brand-name">IntelliSOC</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.path === '/alerts' && realAlerts.length > 0 && (
              <span className="nav-badge danger">{realAlerts.length}</span>
            )}
            {item.path === '/incidents' && incidents.length > 0 && (
              <span className="nav-badge info">{incidents.length}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-status">
        <div className={`sim-indicator ${simStatus.status}`}>
          <span className="sim-dot" />
          <span className="sim-label">
            {simStatus.status === 'running' ? 'Simulation Active' :
             simStatus.status === 'paused'  ? 'Paused' : 'Idle'}
          </span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar