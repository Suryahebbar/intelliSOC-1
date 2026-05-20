export function getInitialTrendData() {
  const data = []
  const now = new Date()
  for (let i = 59; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 1000)
    data.push({
      time: t.toLocaleTimeString('en', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      Critical: 0,
      High: 0,
      Medium: 0,
      Low: 0
    })
  }
  return data
}

export function addTrendPoint(trendData, type, severity = 'info') {
  const now = new Date().toLocaleTimeString('en', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const last = trendData[trendData.length - 1]

  const isHeartbeat = type === 'heartbeat'
  const sevKey = severity.toLowerCase()
  const isCrit = !isHeartbeat && sevKey === 'critical' ? 1 : 0
  const isHigh = !isHeartbeat && sevKey === 'high' ? 1 : 0
  const isMed = !isHeartbeat && sevKey === 'medium' ? 1 : 0
  const isLow = !isHeartbeat && (sevKey === 'low' || sevKey === 'info') ? 1 : 0

  if (last && last.time === now) {
    return trendData.map((p, i) =>
      i === trendData.length - 1
        ? { 
            ...p, 
            Critical: p.Critical + isCrit,
            High: p.High + isHigh,
            Medium: p.Medium + isMed,
            Low: p.Low + isLow
          }
        : p
    )
  }

  const newPoint = {
    time: now,
    Critical: isCrit,
    High: isHigh,
    Medium: isMed,
    Low: isLow
  }

  const updated = [...trendData, newPoint]
  // Keep last 60 seconds of data for a nice moving chart
  return updated.length > 60 ? updated.slice(-60) : updated
}