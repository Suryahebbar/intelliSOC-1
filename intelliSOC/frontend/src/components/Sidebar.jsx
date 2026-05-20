import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSOC } from '../context/useSOC';
import Terminal from './Terminal';

export default function Sidebar() {
  const { stats, simStatus } = useSOC();
  const location = useLocation();
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/alerts', label: 'Security Alerts', icon: '🚨' },
    { path: '/simulate', label: 'Attack Simulations', icon: '🧪' },
    { path: '/settings', label: 'Configurations', icon: '⚙️' },
  ];

  return (
    <div className="sidebar">
      <div className="logo-section">
        <div className="logo-icon">🛡️</div>
        <div className="logo-text">IntelliSOC</div>
      </div>

      <nav className="nav-links">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
        <button 
          className="nav-item" 
          onClick={() => setIsTerminalOpen(true)}
          style={{ background: 'transparent', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: 'inherit', color: 'inherit' }}
        >
          <span>&gt;_</span>
          <span>Mitigation Terminal</span>
        </button>
      </nav>

      <div className="sidebar-stats">
        <div className="sidebar-stat-item">
          <div className="sidebar-stat-label">Events Per Second</div>
          <div className="sidebar-stat-value eps-indicator">
            <span className="live-dot"></span>
            {stats.eventsPerSecond} <small style={{fontSize: '0.6rem', color: 'var(--text-muted)'}}>EPS</small>
          </div>
        </div>
        
        <div className="sidebar-stat-item">
          <div className="sidebar-stat-label">Total Logs</div>
          <div className="sidebar-stat-value" style={{color: 'var(--primary)'}}>
            {stats.totalLogs.toLocaleString()}
          </div>
        </div>

        <div className="sidebar-stat-item">
          <div className="sidebar-stat-label">System Mode</div>
          <div className="sidebar-stat-value" style={{fontSize: '0.8rem', color: simStatus.status === 'running' ? 'var(--success)' : 'var(--warning)'}}>
            {simStatus.status.toUpperCase()}
          </div>
        </div>
      </div>
      
      <Terminal isOpen={isTerminalOpen} onClose={() => setIsTerminalOpen(false)} />
    </div>
  );
}
