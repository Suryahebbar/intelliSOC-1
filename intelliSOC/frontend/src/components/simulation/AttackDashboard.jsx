import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import { wsService } from '../../services/websocket'
import AttackBriefing, { ATTACK_BRIEFINGS } from './AttackBriefing'
import { useSOC } from '../../context/useSOC'
import './Simulation.css'



function ThreatPopup({ alert, onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="threat-popup">
      <div className="threat-popup-inner">
        <div className="threat-popup-icon">🚨</div>
        <div className="threat-popup-body">
          <div className="threat-popup-title">THREAT DETECTED</div>
          <div className="threat-popup-desc">{alert.description}</div>
          <div className="threat-popup-meta">
            <span className={`threat-popup-sev sev-${alert.severity?.toLowerCase()}`}>
              {alert.severity}
            </span>
            <span>Confidence: {(alert.confidence * 100).toFixed(0)}%</span>
            <span>{alert.mitre?.id}</span>
          </div>
        </div>
        <button className="threat-popup-close" onClick={onDismiss}>✕</button>
      </div>
      <div className="threat-popup-progress" />
    </div>
  )
}

function AttackDashboard() {
  const { attackType } = useParams()
  const navigate = useNavigate()
  const { resolvedAlertIds, executedCommands } = useSOC()
  const logsEndRef = useRef(null)

  const [phase, setPhase] = useState('briefing') // briefing | running
  const [logs, setLogs] = useState([])
  const [alerts, setAlerts] = useState([])
  const [incidents, setIncidents] = useState([])
  const [status, setStatus] = useState({ status: 'idle', progress: 0, speed: 1.0 })
  const [profile, setProfile] = useState(null)
  const [isPaused, setIsPaused] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [activeTab, setActiveTab] = useState('logs')
  const [attackStarted, setAttackStarted] = useState(false)
  const [threatPopups, setThreatPopups] = useState([])
  const [redAlert, setRedAlert] = useState(false)
  const logCountRef = useRef(0)
  const isDemo = attackType === 'demo'

  useEffect(() => {
    const loadProfile = async () => {
      if (isDemo) {
        setProfile({
          icon: '🎬',
          name: 'Demo — Multi-Attack Scenario',
          mitre: { id: 'Multiple', technique: 'Cross-layer', tactic: 'Multiple' },
          indicators: [
            'Brute force from 192.168.1.100',
            'C2 beaconing to suspicious domain',
            'False positive: admin backup job'
          ]
        })
        return
      }
      try {
        const data = await api.getAttackProfiles()
        const p = data.profiles.find(p => p.id === attackType)
        setProfile(p)
      } catch (err) {
        console.error('Failed to load profile:', err)
      }
    }
    loadProfile()
  }, [attackType, isDemo])

  useEffect(() => {
    if (phase !== 'running') return

    const unsubLog = wsService.onLog((log) => {
      logCountRef.current += 1
      
      const isNormal = log.event_type === 'normal_activity'
      
      const enriched = {
        ...log,
        logPhase: isNormal ? 'normal' : 'attack'
      }

      // If this is the first attack log, trigger alert
      if (!isNormal) {
        setAttackStarted(prev => {
          if (!prev) {
            setRedAlert(true)
            setTimeout(() => setRedAlert(false), 6000)
            return true
          }
          return prev
        })
      }

      setLogs(prev => [...prev, enriched])
    })

    const unsubAlert = wsService.onAlert((alert) => {
      if (alert.alert_type === 'correlated_incident') {
        setIncidents(prev => [...prev, alert])
      } else {
        setAlerts(prev => [...prev, alert])
        if (!alert.is_false_positive) {
          setThreatPopups(prev => {
            const next = [...prev, { ...alert, popupId: Date.now() + Math.random() }]
            return next.slice(-3)
          })
        }
      }
    })

    const unsubStatus = wsService.onStatus((newStatus) => {
      setStatus(newStatus)
      if (newStatus.status === 'paused') setIsPaused(true)
      if (newStatus.status === 'running') setIsPaused(false)
    })

    return () => {
      unsubLog()
      unsubAlert()
      unsubStatus()
    }
  }, [phase, attackType])

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const handleStart = async () => {
    setPhase('running')
    try {
      if (isDemo) {
        await api.startCombo(['brute_force', 'c2_beacon', 'false_positive'], 2.0)
      } else {
        await api.startSimulation(attackType, 1.0)
      }
    } catch {
      // ignore
    }
  }

  const handlePause = async () => {
    if (isPaused) await api.resumeSimulation()
    else await api.pauseSimulation()
  }

  const handleStop = async () => {
    await api.stopSimulation()
    navigate('/simulate')
  }

  const handleSpeedChange = async (speed) => {
    await api.updateSpeed(speed)
  }

  const dismissPopup = (popupId) => {
    setThreatPopups(prev => prev.filter(p => p.popupId !== popupId))
  }

  const getLayerColor = (layer) => {
    switch (layer) {
      case 'network':     return '#3b82f6'
      case 'endpoint':    return '#22c55e'
      case 'application': return '#f97316'
      default:            return '#6b7280'
    }
  }

  const getSeverityClass = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return 'severity-critical'
      case 'high':     return 'severity-high'
      case 'medium':   return 'severity-medium'
      case 'low':      return 'severity-low'
      default:         return 'severity-info'
    }
  }

  const falsePositiveAlerts = alerts.filter(a => a.is_false_positive)
  const realAlerts = alerts.filter(a => !a.is_false_positive)

  if (!profile) return <div className="loading">Loading...</div>

  // Show briefing screen
  if (phase === 'briefing') {
    return <AttackBriefing attackType={attackType} profile={profile} onStart={handleStart} />
  }

  return (
    <div className={`attack-dashboard ${redAlert ? 'red-alert-active' : ''}`}>

      {/* Red Alert Banner */}
      {attackStarted && redAlert && (
        <div className="red-alert-banner">
          <span className="red-alert-pulse" />
          <span className="red-alert-text">
            ⚠️ THREAT DETECTED — {ATTACK_BRIEFINGS[attackType]?.threat_start_msg || 'Attack in progress'}
          </span>
          <span className="red-alert-pulse" />
        </div>
      )}

      {/* Threat Popups */}
      <div className="threat-popups-container">
        {threatPopups.slice(-3).map(popup => (
          <ThreatPopup
            key={popup.popupId}
            alert={popup}
            onDismiss={() => dismissPopup(popup.popupId)}
          />
        ))}
      </div>

      {/* Header */}
      <div className="dashboard-header">
        <div className="attack-info">
          <button className="back-btn" onClick={() => navigate('/simulate')}>← Back</button>
          <h2>{profile.icon} {profile.name}</h2>
          <span className="mitre-badge">
            {profile.mitre.id} — {profile.mitre.technique}
          </span>
          {isDemo && <span className="demo-badge">🎬 DEMO MODE</span>}
          {attackStarted && (
            <span className="attack-live-badge">🔴 LIVE THREAT</span>
          )}
        </div>

        <div className="controls">
          <div className="speed-control">
            <label>Speed:</label>
            <select
              value={status.speed || 1.0}
              onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={5}>5x</option>
              <option value={10}>10x</option>
            </select>
          </div>
          <button
            className={`control-btn ${isPaused ? 'resume' : 'pause'}`}
            onClick={handlePause}
          >
            {isPaused ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button className="control-btn stop" onClick={handleStop}>⏹ Stop</button>
        </div>
      </div>

      {/* Progress */}
      <div className="progress-section">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${status.progress || 0}%` }} />
        </div>
        <span className="progress-text">{Math.round(status.progress || 0)}%</span>
      </div>

      {/* Correlated Incidents Banner */}
      {incidents.length > 0 && (
        <div className="incidents-banner">
          <span className="incidents-icon">🔗</span>
          <strong>{incidents.length} Cross-Layer Incident{incidents.length > 1 ? 's' : ''} Detected</strong>
          <span className="incidents-detail">
            {incidents[incidents.length - 1].description}
          </span>
          <span className="incidents-confidence">
            Confidence: {(incidents[incidents.length - 1].confidence * 100).toFixed(0)}%
          </span>
        </div>
      )}

      {/* False Positive Banner */}
      {falsePositiveAlerts.length > 0 && (
        <div className="fp-banner">
          <span>⚠️</span>
          <strong>False Positive Detected:</strong>
          <span>Legitimate admin backup job flagged — see Alerts tab for details</span>
        </div>
      )}

      {/* Main Content */}
      <div className="dashboard-content">
        <div className="left-panel">
          <div className="tabs">
            <button className={activeTab === 'logs' ? 'active' : ''} onClick={() => setActiveTab('logs')}>
              📜 Logs ({logs.length})
            </button>
            <button className={activeTab === 'alerts' ? 'active' : ''} onClick={() => setActiveTab('alerts')}>
              🚨 Alerts ({realAlerts.length})
              {falsePositiveAlerts.length > 0 && (
                <span className="fp-badge">+{falsePositiveAlerts.length} FP</span>
              )}
            </button>
            <button className={activeTab === 'incidents' ? 'active' : ''} onClick={() => setActiveTab('incidents')}>
              🔗 Incidents ({incidents.length})
            </button>
            <button className={activeTab === 'playbook' ? 'active' : ''} onClick={() => setActiveTab('playbook')}>
              📋 Playbook
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'logs' && (
              <div className="logs-panel">
                <div className="logs-list">
                  {logs.map((log, idx) => (
                    <div
                      key={idx}
                      className={`log-entry ${getSeverityClass(log.severity)} ${log.logPhase === 'attack' ? 'log-attack' : 'log-normal'}`}
                    >
                      <span className={`log-phase-tag ${log.logPhase}`}>
                        {log.logPhase === 'normal' ? '✅ NORMAL' : '⚠️ ATTACK'}
                      </span>
                      <span className="layer-badge" style={{ backgroundColor: getLayerColor(log.layer) }}>
                        {log.layer}
                      </span>
                      <span className="timestamp">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      {log.attack_type && (
                        <span className="attack-tag">{log.attack_type}</span>
                      )}
                      <span className="message">{log.message}</span>
                    </div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="alerts-panel">
                {alerts.length === 0 ? (
                  <p className="no-alerts">No threats detected yet...</p>
                ) : (
                  alerts.map((alert, idx) => (
                    <div
                      key={idx}
                      className={`alert-card ${getSeverityClass(alert.severity)} ${alert.is_false_positive ? 'false-positive' : ''}`}
                      onClick={() => {
                        setSelectedAlert(alert)
                        setActiveTab('playbook')
                      }}
                    >
                      <div className="alert-header">
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <span className="alert-id">{alert.alert_id}</span>
                          {resolvedAlertIds.has(alert.alert_id) && <span className="resolved-badge">✅ RESOLVED</span>}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          {alert.is_false_positive && <span className="fp-tag">⚠️ FALSE POSITIVE</span>}
                          <span className={`severity-badge ${alert.severity?.toLowerCase()}`}>
                            {alert.severity}
                          </span>
                        </div>
                      </div>
                      <p className="alert-description">{alert.description}</p>
                      <div className="alert-meta">
                        <span>Confidence: {(alert.confidence * 100).toFixed(0)}%</span>
                        <span>{alert.mitre?.id}</span>
                        <span className="alert-category">{alert.threat_category}</span>
                      </div>
                      {alert.reasoning && (
                        <div className="alert-reasoning-preview">
                          💡 {alert.reasoning.slice(0, 80)}...
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'incidents' && (
              <div className="incidents-panel">
                {incidents.length === 0 ? (
                  <p className="no-alerts">No correlated incidents yet...</p>
                ) : (
                  incidents.map((inc, idx) => (
                    <div key={idx} className="incident-card">
                      <div className="incident-header">
                        <span className="incident-id">{inc.incident_id}</span>
                        <span className={`severity-badge ${inc.severity?.toLowerCase()}`}>{inc.severity}</span>
                      </div>
                      <p className="incident-description">{inc.description}</p>
                      <div className="incident-layers">
                        {inc.layers_involved?.map(layer => (
                          <span key={layer} className="layer-badge" style={{ backgroundColor: getLayerColor(layer) }}>
                            {layer}
                          </span>
                        ))}
                      </div>
                      <div className="incident-meta">
                        <span>Confidence: {(inc.confidence * 100).toFixed(0)}%</span>
                        <span>Source: {inc.source_ip}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'playbook' && (
              <div className="playbook-panel">
                {selectedAlert ? (
                  <div className="playbook-content">
                    {selectedAlert.is_false_positive && (
                      <div className="fp-alert-box">
                        <h4>⚠️ FALSE POSITIVE IDENTIFIED</h4>
                        <p>{selectedAlert.false_positive_check}</p>
                      </div>
                    )}
                    {selectedAlert.reasoning && (
                      <div className="reasoning-box">
                        <h4>🤖 AI Reasoning</h4>
                        <p>{selectedAlert.reasoning}</p>
                      </div>
                    )}
                    {selectedAlert.false_positive_check && !selectedAlert.is_false_positive && (
                      <div className="fp-check-box">
                        <h4>🔍 False Positive Analysis</h4>
                        <p>{selectedAlert.false_positive_check}</p>
                      </div>
                    )}
                    <h3>🛡️ Mitigation Playbook</h3>
                    <p className="alert-context">For: {selectedAlert.description}</p>
                    {resolvedAlertIds.has(selectedAlert.alert_id) && (
                      <div className="fp-no-action" style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', color: '#10b981', marginBottom: '1.5rem' }}>
                        ✅ ATTACK RESOLVED — The mitigation commands were successfully executed.
                      </div>
                    )}
                    {selectedAlert.is_false_positive ? (
                      <div className="fp-no-action">
                        ✅ No action required — this is a legitimate activity.
                        Consider whitelisting this source in your DLP policy.
                      </div>
                    ) : (
                      <ol className="playbook-steps">
                        {selectedAlert.playbook?.map((step) => (
                          <li key={step.step} className={`urgency-${step.urgency}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                              <div>
                                <span className="step-num">{step.step}</span>
                                <span className="step-action">{step.action}</span>
                              </div>
                              <span className={`urgency-badge ${step.urgency}`}>{step.urgency}</span>
                            </div>
                            {step.command && (
                              <div className="playbook-command-box" onClick={(e) => e.stopPropagation()}>
                                <span className="playbook-command-text">
                                  {step.command}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  {executedCommands[selectedAlert.alert_id]?.has(step.command) && (
                                    <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 800 }}>✅ EXECUTED</span>
                                  )}
                                  <button className="playbook-copy-btn" onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(step.command); }}>Copy</button>
                                </div>
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                ) : (
                  <div className="playbook-placeholder">
                    <p>Select an alert from the Alerts tab to view its mitigation playbook</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel */}
        <div className="right-panel">
          <div className="stats-card">
            <h3>📊 Statistics</h3>
            <div className="stat-row"><span>Total Events:</span><span>{logs.length}</span></div>
            <div className="stat-row">
              <span>Normal Logs:</span>
              <span style={{ color: 'var(--success)' }}>{logs.filter(l => l.logPhase === 'normal').length}</span>
            </div>
            <div className="stat-row">
              <span>Attack Logs:</span>
              <span style={{ color: 'var(--danger)' }}>{logs.filter(l => l.logPhase === 'attack').length}</span>
            </div>
            <div className="stat-row">
              <span>Real Threats:</span>
              <span style={{ color: 'var(--danger)' }}>{realAlerts.length}</span>
            </div>
            <div className="stat-row">
              <span>False Positives:</span>
              <span style={{ color: 'var(--warning)' }}>{falsePositiveAlerts.length}</span>
            </div>
            <div className="stat-row">
              <span>Correlated:</span>
              <span style={{ color: 'var(--info)' }}>{incidents.length}</span>
            </div>
            <div className="stat-row"><span>Speed:</span><span>{status.speed}x</span></div>
          </div>

          <div className="indicators-card">
            <h3>🚩 Detection Indicators</h3>
            <ul>
              {profile.indicators?.map((indicator, idx) => (
                <li key={idx}>{indicator}</li>
              ))}
            </ul>
          </div>

          <div className="network-visualization">
            <h3>🕸️ Network View</h3>
            <div className="network-diagram">
              <div className={`node attacker ${attackStarted ? 'attacking' : ''}`}>🎭 Attacker</div>
              <div className={`connection ${attackStarted ? 'active' : ''}`}>→</div>
              <div className="node target">🖥️ Target</div>
            </div>
            <p className="network-status">
              {status.status === 'running' && attackStarted ? '🔴 Attack in progress' :
               status.status === 'running' ? '🟡 Monitoring...' :
               status.status === 'paused' ? '⏸ Paused' :
               status.status === 'completed' ? '✅ Completed' : '⏳ Idle'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AttackDashboard