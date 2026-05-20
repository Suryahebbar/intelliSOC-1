import { useSOC } from '../context/useSOC';

export default function AlertsSidebar() {
  const { alerts } = useSOC();
  
  // Get last 10 alerts, reversed
  const recentAlerts = [...alerts].reverse().slice(0, 10);

  return (
    <div className="alerts-sidebar">
      <div className="alerts-sidebar-header">
        <h3 style={{ fontSize: '0.9rem', fontWeight: '800', letterSpacing: '0.05em' }}>🚨 RECENT ALERTS</h3>
        <span className="alert-count-badge">{alerts.length}</span>
      </div>

      <div className="alerts-feed">
        {recentAlerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            No active threats detected.
          </div>
        ) : (
          recentAlerts.map((alert, idx) => (
            <div key={idx} className={`alert-feed-item ${alert.severity?.toLowerCase()}`}>
              <div className="alert-feed-marker"></div>
              <div className="alert-feed-content">
                <div className="alert-feed-top">
                  <span className="alert-feed-type">{alert.attack_type?.replace('_', ' ').toUpperCase() || 'ANOMALY'}</span>
                  <span className="alert-feed-time">{new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="alert-feed-desc">{alert.description}</div>
                <div className="alert-feed-meta">
                  <span>Conf: {(alert.confidence * 100).toFixed(0)}%</span>
                  <span className="alert-feed-layer">{alert.evidence?.[0]?.layer || 'endpoint'}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      <div className="alerts-sidebar-footer">
        <button onClick={() => window.location.href = '/alerts'} className="view-all-alerts-btn">
          VIEW FULL ALERT LOG →
        </button>
      </div>
    </div>
  );
}
