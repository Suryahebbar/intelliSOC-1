import { useState } from 'react'
import { useSOC } from '../context/useSOC'

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

export default function AlertsPage() {
  const { alerts } = useSOC()
  const [severityFilter, setSeverityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [expandedAlert, setExpandedAlert] = useState(null)

  const categories = ['all', ...new Set(alerts.map(a => a.threat_category || a.attack_type).filter(Boolean))]

  const filtered = alerts
    .filter(a => severityFilter === 'all' || a.severity?.toLowerCase() === severityFilter)
    .filter(a => categoryFilter === 'all' || (a.threat_category || a.attack_type) === categoryFilter)
    .sort((a, b) => (SEVERITY_ORDER[a.severity?.toLowerCase()] ?? 9) - (SEVERITY_ORDER[b.severity?.toLowerCase()] ?? 9))

  return (
    
    <div className="alerts-view">
      <header>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Security Alerts</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Advanced threat correlation and response management.</p>
      </header>

      {/* Glassmorphism Filters */}
      <div className="glass-card filter-bar">
        <div className="filter-group">
          <label className="filter-label">Filter by Severity</label>
          <div className="severity-tabs">
            {['all', 'critical', 'high', 'medium', 'low'].map(s => (
              <button
                key={s}
                className={`severity-tab ${severityFilter === s ? 'active' : ''} ${s}`}
                onClick={() => setSeverityFilter(s)}
              >
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Threat Category</label>
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="filter-select"
          >
            {categories.map(c => (
              <option key={c} value={c}>{c === 'all' ? 'All Categories' : c.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
           <div className="filter-label">Result Count</div>
           <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>{filtered.length} <small style={{fontSize: '0.7rem', color: 'var(--text-muted)'}}>ALERTS</small></div>
        </div>
      </div>

      {/* Alert List */}
      <div className="alert-list">
        {filtered.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
            <h3>No threats detected matching current filters.</h3>
            <p>Adjust your filters or launch a new simulation to generate data.</p>
          </div>
        ) : (
          filtered.map((alert, idx) => {
             const isExpanded = expandedAlert === idx;
             return (
              <div key={idx} className="glass-card alert-card">
                <div className="alert-header" onClick={() => setExpandedAlert(isExpanded ? null : idx)}>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{alert.alert_id}</span>
                  <span className={`severity-pill ${alert.severity?.toLowerCase()}`}>{alert.severity}</span>
                  <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--primary)' }}>{(alert.threat_category || alert.attack_type)?.replace(/_/g, ' ').toUpperCase()}</span>
                  <span className="alert-desc">{alert.description}</span>
                  <span className="mono" style={{ fontSize: '0.85rem' }}>{(alert.confidence * 100).toFixed(0)}%</span>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                  <span style={{ textAlign: 'center' }}>{isExpanded ? '▲' : '▼'}</span>
                </div>

                {isExpanded && (
                  <div className="alert-details">
                    <div className="detail-box">
                      <h4>🎯 MITRE ATT&CK</h4>
                      <div className="detail-content">
                        <div><strong>Tactic:</strong> {alert.mitre?.tactic}</div>
                        <div><strong>Technique:</strong> {alert.mitre?.technique}</div>
                        <span className="mitre-badge">{alert.mitre?.id}</span>
                      </div>
                    </div>

                    <div className="detail-box">
                      <h4>🤖 AI REASONING</h4>
                      <div className="detail-content">
                        {alert.reasoning || 'No analysis available.'}
                      </div>
                    </div>

                    <div className="detail-box">
                      <h4>🛡️ RESPONSE PLAYBOOK</h4>
                      <div className="detail-content">
                        {alert.playbook?.map((step, sidx) => (
                          <div key={sidx} className="playbook-step">
                            <span className="step-num">{step.step}</span>
                            <span>{step.action}</span>
                          </div>
                        ))}
                        {!alert.playbook && <p>No automated playbook available.</p>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
             )
          })
        )}
      </div>
    </div>
  )
}