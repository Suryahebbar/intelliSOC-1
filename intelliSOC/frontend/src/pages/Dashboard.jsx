import { useState, useEffect } from 'react'
import { useSOC } from '../context/useSOC'
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import NetworkAttackGraph from '../components/NetworkAttackGraph'

const SEVERITY_COLORS = {
  Critical: '#ef4444', // Red
  High: '#f59e0b',     // Orange
  Medium: '#eab308',   // Yellow
  Low: '#38bdf8'       // Light Blue
}

const THREAT_COLORS = {
  'Malware': '#ef4444',
  'Phishing': '#f59e0b',
  'Network Attack': '#eab308',
  'Data Exfiltration': '#38bdf8'
}

export default function Dashboard() {
  const { stats, alerts, logs, resolvedAlertIds } = useSOC()
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const recentLogs = [...logs].reverse().slice(0, 10)

  // Dynamic Area Chart Data
  const triageData = stats.trendData.map(point => ({
    name: point.time,
    Critical: point.Critical || 0,
    High: point.High || 0,
    Medium: point.Medium || 0,
    Low: point.Low || 0
  }))

  // Dynamic Donut Chart Data
  const unresolvedAlerts = alerts.filter(a => !resolvedAlertIds.has(a.alert_id))
  
  const threatCounts = unresolvedAlerts.reduce((acc, alert) => {
    const rawCat = alert.threat_category || alert.attack_type || 'Unknown'
    const cat = rawCat.replace(/_/g, ' ')
    // capitalize words
    const displayCat = cat.replace(/\b\w/g, l => l.toUpperCase())
    acc[displayCat] = (acc[displayCat] || 0) + 1
    return acc
  }, {})

  const intelData = Object.entries(threatCounts).map(([name, value]) => ({ name, value }))
  
  // Assign dynamic colors for threat intelligence
  const dynamicThreatColors = {}
  const colorPalette = ['#ef4444', '#f59e0b', '#eab308', '#38bdf8', '#8b5cf6', '#ec4899', '#10b981']
  intelData.forEach((entry, idx) => {
    dynamicThreatColors[entry.name] = THREAT_COLORS[entry.name] || colorPalette[idx % colorPalette.length]
  })

  const metrics = [
    { 
      title: 'Active Alerts', 
      value: unresolvedAlerts.length.toString(), 
      trend: 'Live', 
      trendDown: false, 
      subtext: `Critical: ${unresolvedAlerts.filter(a => a.severity?.toLowerCase() === 'critical').length}   High: ${unresolvedAlerts.filter(a => a.severity?.toLowerCase() === 'high').length}   Medium: ${unresolvedAlerts.filter(a => a.severity?.toLowerCase() === 'medium').length}`, 
      icon: '🔺', 
      iconColor: 'var(--danger)' 
    },
    { 
      title: 'Total Logs Ingested', 
      value: stats.totalLogs.toLocaleString(), 
      trend: `${stats.eventsPerSecond} EPS`, 
      trendDown: false, 
      subtext: 'Real-time Network & Endpoint Events', 
      icon: '🛡️', 
      iconColor: 'var(--success)' 
    },
    { 
      title: 'Incidents Detected', 
      value: stats.totalIncidents.toString(), 
      trend: 'Correlated', 
      trendDown: false, 
      subtext: 'High-confidence attack paths', 
      icon: '⏱️', 
      iconColor: 'var(--info)' 
    },
    { 
      title: 'Unique Threat Types', 
      value: new Set(unresolvedAlerts.map(a => a.threat_category).filter(Boolean)).size.toString(), 
      trend: 'Active', 
      trendDown: false, 
      subtext: 'Categorized threat vectors identified', 
      icon: '📡', 
      iconColor: 'var(--accent)' 
    },
  ]

  return (
    <div className="dashboard-view" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header Row */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Dashboard View</h1>
        
        {/* Live System Time */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--bg-card)', padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '1rem' }}>⏱️</span>
          <span className="mono" style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
            {time.toLocaleTimeString('en-US', { hour12: false })} UTC{-(time.getTimezoneOffset() / 60) > 0 ? '+' : ''}{-(time.getTimezoneOffset() / 60)}
          </span>
        </div>
      </header>

      {/* Top Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
        {metrics.map((metric, idx) => (
          <div key={idx} className="glass-card" style={{ display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{metric.title}</span>
              <div style={{ 
                width: '24px', height: '24px', borderRadius: '50%', 
                background: `color-mix(in srgb, ${metric.iconColor} 20%, transparent)`, 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 10px ${metric.iconColor}`
              }}>
                <span style={{ fontSize: '0.8rem' }}>{metric.icon}</span>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 800 }}>{metric.value}</span>
              <span style={{ 
                fontSize: '0.75rem', 
                fontWeight: 700, 
                color: metric.trendDown ? 'var(--success)' : 'var(--danger)',
                display: 'flex', alignItems: 'center'
              }}>
                {metric.trendDown ? '↓' : '↑'} {metric.trend}
              </span>
            </div>
            
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
              {metric.subtext}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        
        {/* Left Chart: Live Events Volume & Severity */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Live Events Volume & Severity</h3>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginBottom: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>
            {Object.entries(SEVERITY_COLORS).map(([key, color]) => (
              <span key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }}></div>
                {key}
              </span>
            ))}
          </div>

          <div style={{ flexGrow: 1, minHeight: '250px', background: '#000000', padding: '10px 10px 10px 0', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={triageData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#10b981" strokeOpacity={0.4} vertical={true} horizontal={true} />
                <XAxis dataKey="name" stroke="#10b981" fontSize={11} tickLine={false} axisLine={false} tick={{fill: '#10b981', opacity: 0.7}} />
                <YAxis yAxisId="left" stroke="#10b981" fontSize={11} tickLine={false} axisLine={false} tick={{fill: '#10b981', opacity: 0.7}} />
                <YAxis yAxisId="right" orientation="right" hide={true} />
                <Tooltip 
                  contentStyle={{ background: '#000', border: '1px solid #10b981', borderRadius: '4px' }}
                  itemStyle={{ color: '#fff', fontSize: '12px' }}
                  labelStyle={{ color: '#10b981', fontSize: '12px', marginBottom: '4px' }}
                />
                <Area yAxisId="right" isAnimationActive={false} type="linear" dataKey="Critical" stroke={SEVERITY_COLORS.Critical} fill={SEVERITY_COLORS.Critical} fillOpacity={0.15} strokeWidth={2} dot={false} />
                <Area yAxisId="right" isAnimationActive={false} type="linear" dataKey="High" stroke={SEVERITY_COLORS.High} fill={SEVERITY_COLORS.High} fillOpacity={0.15} strokeWidth={2} dot={false} />
                <Area yAxisId="right" isAnimationActive={false} type="linear" dataKey="Medium" stroke={SEVERITY_COLORS.Medium} fill={SEVERITY_COLORS.Medium} fillOpacity={0.15} strokeWidth={2} dot={false} />
                <Area yAxisId="left" isAnimationActive={false} type="linear" dataKey="Low" stroke={SEVERITY_COLORS.Low} fill={SEVERITY_COLORS.Low} fillOpacity={0.15} strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Chart: Threat Intelligence Donut */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.5rem' }}>Threat Intelligence</h3>
          
          <div style={{ position: 'relative', flexGrow: 1, minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {intelData.length === 0 ? (
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <span style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🛡️</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>No Threats Detected</span>
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={intelData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {intelData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={dynamicThreatColors[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#0b1221', border: '1px solid #1e293b', borderRadius: '4px' }} itemStyle={{ fontSize: '12px' }}/>
                  </PieChart>
                </ResponsiveContainer>
                {/* Donut Center Text */}
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>100%</div>
                </div>
              </>
            )}
          </div>
          
          {/* Donut Legend */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>
            {intelData.map((entry) => (
               <span key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                 <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: dynamicThreatColors[entry.name] }}></div>
                 {entry.name}
               </span>
            ))}
          </div>
        </div>
      </div>

      {/* Network Attack Graph */}
      <div className="glass-card" style={{ padding: '0' }}>
        <NetworkAttackGraph />
      </div>

      {/* Mitigation Status */}
      {resolvedAlertIds.size > 0 && (
        <div className="glass-card" style={{ border: '1px solid #10b981', background: 'color-mix(in srgb, #10b981 5%, transparent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#10b981' }}>✅ Resolved Threats</h3>
            <span style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 800 }}>{resolvedAlertIds.size} RESOLVED</span>
          </div>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {alerts.filter(a => resolvedAlertIds.has(a.alert_id)).map(alert => (
              <div key={alert.alert_id} style={{ padding: '0.75rem', background: 'rgba(0,0,0,0.3)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontWeight: 800, color: '#fff', marginRight: '1rem' }}>{alert.alert_id}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{alert.description}</span>
                </div>
                <span style={{ padding: '2px 8px', background: '#10b981', color: '#000', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 800 }}>MITIGATED</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Logs Table (Keeping this as it's useful for the actual app) */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Live Ingestion Stream</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--info)' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--info)', animation: 'pulse 2s infinite' }}></div>
            ACTIVE MONITORING
          </div>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Layer</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Source</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Description</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Severity</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    Waiting for events...
                  </td>
                </tr>
              ) : (
                recentLogs.map((log, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ color: log.layer === 'network' ? 'var(--info)' : 'var(--success)', fontWeight: 700, fontSize: '0.7rem' }}>
                        {log.layer?.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', fontFamily: 'JetBrains Mono', fontSize: '0.8rem' }}>
                      {(log.attack_type || log.is_simulated) && <span style={{ color: 'var(--danger)', marginRight: '6px', fontWeight: 800 }}>[SIM]</span>}
                      {log.src_ip || log.source || 'internal'}
                    </td>
                    <td style={{ padding: '0.75rem', fontSize: '0.85rem' }}>{log.message}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ 
                        padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
                        background: `color-mix(in srgb, ${SEVERITY_COLORS[log.severity] || 'var(--info)'} 20%, transparent)`,
                        color: SEVERITY_COLORS[log.severity] || 'var(--info)'
                      }}>
                        {log.severity || 'INFO'}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', fontFamily: 'JetBrains Mono', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}