import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import './Simulation.css'

const LAYER_INFO = {
  brute_force:      { layers: ['network', 'application'], primary: 'application' },
  c2_beacon:        { layers: ['network', 'endpoint', 'application'], primary: 'network' },
  lateral_movement: { layers: ['network', 'endpoint'], primary: 'endpoint' },
  data_exfiltration:{ layers: ['network', 'application', 'endpoint'], primary: 'network' },
}

const LAYER_COLORS = {
  network:     { bg: 'rgba(59,130,246,0.15)', border: '#3b82f6', color: '#3b82f6' },
  endpoint:    { bg: 'rgba(34,197,94,0.15)',  border: '#22c55e', color: '#22c55e' },
  application: { bg: 'rgba(249,115,22,0.15)', border: '#f97316', color: '#f97316' },
}

function LayerBadge({ layer }) {
  const c = LAYER_COLORS[layer]
  return (
    <span className="sim-layer-badge" style={{
      background: c.bg,
      border: `1px solid ${c.border}`,
      color: c.color
    }}>
      {layer === 'network' ? '🔵' : layer === 'endpoint' ? '🟢' : '🟠'} {layer}
    </span>
  )
}

function SimulationHub() {
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [startingDemo, setStartingDemo] = useState(false)
  const [activeLayerFilter, setActiveLayerFilter] = useState('all')
  const navigate = useNavigate()

  useEffect(() => {
    const init = async () => {
      try {
        const data = await api.getAttackProfiles()
        setProfiles(data.profiles)
        setLoading(false)
      } catch {
        setError('Failed to load attack profiles')
        setLoading(false)
      }
    }
    init()
  }, [])

  const startSimulation = async (attackType) => {
    try {
      await api.stopSimulation()
    } catch (err) {
      // ignore
    }
    navigate(`/simulate/${attackType}`)
  }

  const startDemo = async () => {
    setStartingDemo(true)
    try {
      await api.stopSimulation()
    } catch (err) {
      // ignore
    }
    navigate('/simulate/demo')
  }

  const filteredProfiles = profiles.filter(p => {
    if (activeLayerFilter === 'all') return true
    return LAYER_INFO[p.id]?.layers.includes(activeLayerFilter)
  })

  if (loading) return <div className="loading">Loading attack profiles...</div>
  if (error) return <div className="error">{error}</div>

  return (
    <div className="sim-hub">

      {/* Page Header */}
      <div className="sim-hub-header">
        <div>
          <h2 className="sim-hub-title">🔬 Attack Simulation Lab</h2>
          <p className="sim-hub-subtitle">
            Select an attack scenario to simulate synthetic logs across network,
            endpoint and application layers with live threat detection
          </p>
        </div>
      </div>

      {/* Demo Banner */}
      <div className="sim-demo-banner">
        <div className="sim-demo-left">
          <span className="sim-demo-icon">🎬</span>
          <div>
            <div className="sim-demo-title">Simulation Engine</div>
            <div className="sim-demo-desc">
              Runs <strong>Brute Force + C2 Beaconing + False Positive</strong> simultaneously.
              Showcases cross-layer correlation, AI reasoning, and false positive detection.
            </div>
            <div className="sim-demo-layers">
              <LayerBadge layer="network" />
              <LayerBadge layer="endpoint" />
              <LayerBadge layer="application" />
              <span className="sim-demo-speed">⚡ 2x Speed</span>
            </div>
          </div>
        </div>
        <button
          className="sim-demo-btn"
          onClick={startDemo}
          disabled={startingDemo}
        >
          {startingDemo ? '⏳ Starting...' : '🚀 Launch Demo'}
        </button>
      </div>

      {/* Layer Filter */}
      <div className="sim-filter-bar">
        <span className="sim-filter-label">Filter by Layer:</span>
        {['all', 'network', 'endpoint', 'application'].map(layer => (
          <button
            key={layer}
            className={`sim-filter-btn ${activeLayerFilter === layer ? 'active' : ''}`}
            style={activeLayerFilter === layer && layer !== 'all'
              ? { borderColor: LAYER_COLORS[layer]?.border, color: LAYER_COLORS[layer]?.color, background: LAYER_COLORS[layer]?.bg }
              : {}}
            onClick={() => setActiveLayerFilter(layer)}
          >
            {layer === 'all' ? '🌐 All' :
             layer === 'network' ? '🔵 Network' :
             layer === 'endpoint' ? '🟢 Endpoint' : '🟠 Application'}
            <span className="sim-filter-count">
              {layer === 'all' ? profiles.length
                : profiles.filter(p => LAYER_INFO[p.id]?.layers.includes(layer)).length}
            </span>
          </button>
        ))}
      </div>

      {/* Attack Cards Grid */}
      <div className="sim-cards-grid">
        {filteredProfiles.map((profile) => {
          const layerInfo = LAYER_INFO[profile.id]
          return (
            <div key={profile.id} className="sim-card">

              {/* Card Header */}
              <div className="sim-card-header">
                <span className="sim-card-icon">{profile.icon}</span>
                <div className="sim-card-title-block">
                  <h3 className="sim-card-title">{profile.name}</h3>
                  <span className="sim-card-mitre">{profile.mitre.id} · {profile.mitre.tactic}</span>
                </div>
                <span className={`sim-card-sev sev-${profile.severity?.toLowerCase()}`}>
                  {profile.severity}
                </span>
              </div>

              {/* Description */}
              <p className="sim-card-desc">{profile.description}</p>

              {/* Layers involved */}
              <div className="sim-card-layers">
                <span className="sim-card-layers-label">Layers:</span>
                {layerInfo?.layers.map(layer => (
                  <LayerBadge key={layer} layer={layer} />
                ))}
              </div>

              {/* Endpoints/Signals */}
              <div className="sim-card-endpoints">
                <div className="sim-card-endpoints-title">🔍 Detection Signals</div>
                <div className="sim-card-endpoints-list">
                  {profile.indicators?.slice(0, 4).map((ind, i) => (
                    <div key={i} className="sim-card-endpoint-item">
                      <span className="sim-endpoint-dot" />
                      {ind}
                    </div>
                  ))}
                </div>
              </div>

              {/* Meta row */}
              <div className="sim-card-meta">
                <span className="sim-card-meta-item">⏱ {profile.duration_seconds}s</span>
                <span className="sim-card-meta-item">🎯 {profile.mitre.technique}</span>
              </div>

              {/* Start Button */}
              <button
                className="sim-start-btn"
                onClick={() => startSimulation(profile.id)}
              >
                ▶ Start Simulation
              </button>
            </div>
          )
        })}
      </div>

      {/* How it works */}
      <div className="sim-how-card">
        <h3>⚙️ How It Works</h3>
        <div className="sim-how-steps">
          {[
            { icon: '1', text: 'Select an attack scenario above or launch Demo mode' },
            { icon: '2', text: 'Synthetic logs stream live across Network, Endpoint & Application layers' },
            { icon: '3', text: 'Cross-layer correlation engine detects multi-layer incidents in real-time' },
            { icon: '4', text: 'AI reasoning explains each alert with plain-English justification' },
            { icon: '5', text: 'False positives are automatically identified and flagged' },
          ].map(step => (
            <div key={step.icon} className="sim-how-step">
              <span className="sim-how-num">{step.icon}</span>
              <span className="sim-how-text">{step.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SimulationHub