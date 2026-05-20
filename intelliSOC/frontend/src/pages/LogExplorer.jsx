import { useState, useMemo, useRef } from 'react'
import { useSOC } from '../context/useSOC'

const LAYER_COLORS = {
  network: '#3b82f6',
  endpoint: '#22c55e',
  application: '#f97316'
}

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#f59e0b',
  low: '#22c55e',
  info: '#06b6d4'
}

function LogExplorer() {
  const { logs } = useSOC()
  const [activeLayer, setActiveLayer] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedLog, setSelectedLog] = useState(null)
  const [paused, setPaused] = useState(false)
  const [frozenLogs, setFrozenLogs] = useState([])
  const bottomRef = useRef(null)

  const handlePauseToggle = () => {
    if (!paused) {
      // Freeze a snapshot of current logs when pausing
      setFrozenLogs(logs)
    }
    setPaused(p => !p)
  }

  const displayedLogs = paused ? frozenLogs : logs

  const filtered = useMemo(() => displayedLogs.filter(log => {
    const layerMatch = activeLayer === 'all' || log.layer === activeLayer
    const searchMatch = !search ||
      log.message?.toLowerCase().includes(search.toLowerCase()) ||
      log.source_ip?.includes(search) ||
      log.dest_ip?.includes(search)
    return layerMatch && searchMatch
  }), [displayedLogs, activeLayer, search])

  const layerCounts = useMemo(() => ({
    all: displayedLogs.length,
    network: displayedLogs.filter(l => l.layer === 'network').length,
    endpoint: displayedLogs.filter(l => l.layer === 'endpoint').length,
    application: displayedLogs.filter(l => l.layer === 'application').length,
  }), [displayedLogs])

  return (
    <div className="log-explorer">
      <div className="log-controls">
        <div className="layer-tabs">
          {['all', 'network', 'endpoint', 'application'].map(layer => (
            <button
              key={layer}
              className={`layer-tab ${activeLayer === layer ? 'active' : ''}`}
              style={activeLayer === layer && layer !== 'all'
                ? { borderColor: LAYER_COLORS[layer], color: LAYER_COLORS[layer] }
                : {}}
              onClick={() => setActiveLayer(layer)}
            >
              {layer === 'all' ? '🌐' : layer === 'network' ? '🔵' : layer === 'endpoint' ? '🟢' : '🟠'} {layer.toUpperCase()}
              <span className="layer-count">{layerCounts[layer]}</span>
            </button>
          ))}
        </div>

        <div className="log-search">
          <input
            type="text"
            placeholder="Search by message, IP address..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="search-input"
          />
        </div>

        <button
          className={`pause-stream-btn ${paused ? 'paused' : ''}`}
          onClick={handlePauseToggle}
        >
          {paused ? '▶ Resume Stream' : '⏸ Pause Stream'}
        </button>
      </div>

      <div className="log-explorer-body">
        <div className={`log-stream ${selectedLog ? 'split' : ''}`}>
          <div className="log-stream-header">
            <span>{filtered.length} events</span>
            {paused && <span className="paused-badge">⏸ PAUSED</span>}
          </div>

          <div className="log-stream-list">
            {filtered.length === 0 ? (
              <div className="log-empty">
                No logs yet. Start a simulation to see live events.
              </div>
            ) : (
              filtered.map((log, idx) => (
                <div
                  key={idx}
                  className={`log-row ${selectedLog === log ? 'selected' : ''}`}
                  style={{ borderLeftColor: SEVERITY_COLORS[log.severity] || '#475569' }}
                  onClick={() => setSelectedLog(selectedLog === log ? null : log)}
                >
                  <span
                    className="log-layer-badge"
                    style={{ background: LAYER_COLORS[log.layer] || '#6b7280' }}
                  >
                    {log.layer}
                  </span>
                  <span className="log-time">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="log-type">{log.event_type || log.type}</span>
                  <span className="log-src">{log.source_ip || '—'}</span>
                  <span className="log-arrow">→</span>
                  <span className="log-dst">{log.dest_ip || '—'}</span>
                  <span className="log-msg">{log.message}</span>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {selectedLog && (
          <div className="log-detail-panel">
            <div className="detail-header">
              <h3>Event Details</h3>
              <button className="close-btn" onClick={() => setSelectedLog(null)}>✕</button>
            </div>

            <div className="detail-section">
              <div className="detail-row">
                <span className="detail-key">Layer</span>
                <span className="detail-val" style={{ color: LAYER_COLORS[selectedLog.layer] }}>
                  {selectedLog.layer?.toUpperCase()}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Severity</span>
                <span className="detail-val" style={{ color: SEVERITY_COLORS[selectedLog.severity] }}>
                  {selectedLog.severity?.toUpperCase()}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Type</span>
                <span className="detail-val">{selectedLog.event_type || selectedLog.type}</span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Source IP</span>
                <span className="detail-val mono">{selectedLog.source_ip || '—'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Dest IP</span>
                <span className="detail-val mono">{selectedLog.dest_ip || '—'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Attack Type</span>
                <span className="detail-val">{selectedLog.attack_type || '—'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Timestamp</span>
                <span className="detail-val mono">
                  {new Date(selectedLog.timestamp).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-key">Message</div>
              <div className="detail-message">{selectedLog.message}</div>
            </div>

            {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
              <div className="detail-section">
                <div className="detail-key">Raw Details</div>
                <pre className="detail-json">
                  {JSON.stringify(selectedLog.details, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default LogExplorer