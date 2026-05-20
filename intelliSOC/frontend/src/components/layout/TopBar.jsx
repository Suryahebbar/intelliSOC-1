import { useSOC } from "../../context/useSOC";
import { api } from '../../services/api'

function TopBar({ title }) {
  const { stats, simStatus, clearAll } = useSOC()

  const handleClear = async () => {
    await api.clearAlerts()
    clearAll()
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-breadcrumb">🏠 IntelliSOC</span>
        <span className="topbar-sep">›</span>
        <span className="topbar-title">{title}</span>
      </div>

      <div className="topbar-right">
        <div className="topbar-stat">
          <span className="topbar-stat-value">{stats.eventsPerSecond}</span>
          <span className="topbar-stat-label">events/sec</span>
        </div>
        <div className="topbar-stat">
          <span className="topbar-stat-value">{stats.totalLogs}</span>
          <span className="topbar-stat-label">total logs</span>
        </div>
        <div className={`topbar-sim-badge ${simStatus.status}`}>
          {simStatus.status === 'running' ? `⚡ ${Math.round(simStatus.progress || 0)}%` :
           simStatus.status === 'paused'  ? '⏸ Paused' :
           simStatus.status === 'completed' ? '✅ Done' : '⏳ Idle'}
        </div>
        <button className="topbar-clear-btn" onClick={handleClear}>
          🗑 Clear
        </button>
      </div>
    </header>
  )
}

export default TopBar