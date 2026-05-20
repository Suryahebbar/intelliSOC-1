import { useSOC } from '../context/useSOC'

const LAYER_COLORS = {
  network: '#3b82f6',
  endpoint: '#22c55e',
  application: '#f97316'
}

function IncidentsPage() {
  const { incidents, alerts } = useSOC()

  const getRelatedAlerts = (incident) =>
    alerts.filter(a => a.evidence?.[0]?.source_ip === incident.source_ip)

  return (
    <div className="incidents-page">
      <div className="incidents-intro">
        <h2>🔗 Correlated Incidents</h2>
        <p>
          These incidents were detected when the same source IP triggered alerts
          across <strong>2 or more layers</strong> simultaneously — the strongest
          signal of a real attack vs noise.
        </p>
      </div>

      {incidents.length === 0 ? (
        <div className="page-empty">
          No correlated incidents yet. Run the Demo simulation to see cross-layer
          detection in action.
        </div>
      ) : (
        <div className="incidents-list">
          {[...incidents].reverse().map((inc, idx) => {
            const related = getRelatedAlerts(inc)
            return (
              <div key={idx} className="incident-full-card">
                {/* Header */}
                <div className="inc-card-header">
                  <div className="inc-id-block">
                    <span className="inc-id">{inc.incident_id}</span>
                    <span className={`inc-sev sev-${inc.severity?.toLowerCase()}`}>
                      {inc.severity}
                    </span>
                  </div>
                  <div className="inc-confidence">
                    <span className="conf-label">Confidence</span>
                    <span className="conf-bar-wrap">
                      <span
                        className="conf-bar-fill"
                        style={{ width: `${(inc.confidence * 100).toFixed(0)}%` }}
                      />
                    </span>
                    <span className="conf-pct">{(inc.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>

                {/* Description */}
                <p className="inc-description">{inc.description}</p>

                {/* Layers involved */}
                <div className="inc-layers-row">
                  <span className="inc-layers-label">Layers Correlated:</span>
                  {inc.layers_involved?.map(layer => (
                    <span
                      key={layer}
                      className="layer-pill"
                      style={{ background: LAYER_COLORS[layer], color: 'white' }}
                    >
                      {layer}
                    </span>
                  ))}
                </div>

                {/* Source IP */}
                <div className="inc-meta-row">
                  <div className="inc-meta-item">
                    <span className="inc-meta-label">Source IP</span>
                    <span className="inc-meta-val mono">{inc.source_ip}</span>
                  </div>
                  <div className="inc-meta-item">
                    <span className="inc-meta-label">Attack Type</span>
                    <span className="inc-meta-val">{inc.attack_type?.replace('_', ' ')}</span>
                  </div>
                  <div className="inc-meta-item">
                    <span className="inc-meta-label">Detected At</span>
                    <span className="inc-meta-val mono">
                      {new Date(inc.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                {/* Related Alerts */}
                {related.length > 0 && (
                  <div className="inc-related">
                    <h4>🚨 Related Alerts ({related.length})</h4>
                    <div className="inc-related-list">
                      {related.map((a, i) => (
                        <div key={i} className="inc-related-item">
                          <span className="mono">{a.alert_id}</span>
                          <span>{a.description?.slice(0, 60)}...</span>
                          <span className={`sev-dot ${a.severity?.toLowerCase()}`}>
                            {a.severity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Why this matters */}
                <div className="inc-why">
                  <h4>💡 Why This is High Confidence</h4>
                  <p>
                    Single-layer alerts can be false positives. When the same source IP
                    ({inc.source_ip}) triggers suspicious activity across{' '}
                    {inc.layers_involved?.join(' + ')} layers at the same time,
                    the probability of a false positive drops below 5%.
                    Confidence boosted to <strong>{(inc.confidence * 100).toFixed(0)}%</strong>.
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default IncidentsPage