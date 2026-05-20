import { useState, useEffect, useRef } from 'react'
import { SOCContext } from './SOCContext'
import { wsService } from '../services/websocket'
import { addTrendPoint, getInitialTrendData } from './trendUtils'

export function SOCProvider({ children }) {
  const [logs, setLogs] = useState([])
  const [alerts, setAlerts] = useState([])
  const [incidents, setIncidents] = useState([])
  const [resolvedAlertIds, setResolvedAlertIds] = useState(new Set())
  const [executedCommands, setExecutedCommands] = useState({}) // { alert_id: Set(commands) }
  const [simStatus, setSimStatus] = useState({ status: 'idle' })
  const [stats, setStats] = useState({
    totalLogs: 0,
    totalAlerts: 0,
    totalIncidents: 0,
    criticalAlerts: 0,
    eventsPerSecond: 0,
    alertsBySeverity: { critical: 0, high: 0, medium: 0, info: 0 },
    trendData: getInitialTrendData()
  })

  const logCountRef = useRef(0)
  const lastUpdateRef = useRef(Date.now())

  useEffect(() => {
    wsService.connect()

    const unsubLog = wsService.onLog((log) => {
      setLogs(prev => [log, ...prev].slice(0, 50))
      logCountRef.current += 1
      const sev = log.severity?.toLowerCase() || 'info'
      setStats(prev => ({ 
        ...prev, 
        totalLogs: prev.totalLogs + 1,
        trendData: addTrendPoint(prev.trendData, 'log', sev)
      }))
    })

    const unsubAlert = wsService.onAlert((alert) => {
      if (alert.incident_id) {
        setIncidents(prev => [alert, ...prev])
        setStats(prev => ({ 
          ...prev, 
          totalIncidents: prev.totalIncidents + 1,
          trendData: addTrendPoint(prev.trendData, 'incident')
        }))
      } else {
        setAlerts(prev => [alert, ...prev])
        const sev = alert.severity?.toLowerCase() || 'info'
        setStats(prev => ({
          ...prev,
          totalAlerts: prev.totalAlerts + 1,
          criticalAlerts: sev === 'critical' ? prev.criticalAlerts + 1 : prev.criticalAlerts,
          alertsBySeverity: {
            ...prev.alertsBySeverity,
            [sev]: (prev.alertsBySeverity[sev] || 0) + 1
          },
          trendData: addTrendPoint(prev.trendData, 'alert', sev)
        }))
      }
    })

    const unsubStatus = wsService.onStatus((s) => {
      if (typeof s === 'string') setSimStatus({ status: s })
      else setSimStatus(s)
    })

    // EPS Calculator Interval
    const epsInterval = setInterval(() => {
      const now = Date.now()
      const delta = (now - lastUpdateRef.current) / 1000
      const currentEps = Math.round(logCountRef.current / delta)
      
      setStats(prev => ({ 
        ...prev, 
        eventsPerSecond: currentEps,
        trendData: addTrendPoint(prev.trendData, 'heartbeat', 'info') // Keep graph moving
      }))
      
      logCountRef.current = 0
      lastUpdateRef.current = now
    }, 1000)

    return () => {
      unsubLog()
      unsubAlert()
      unsubStatus()
      clearInterval(epsInterval)
    }
  }, [])

  const resolveAlert = (alertId) => {
    setResolvedAlertIds(prev => {
      const newSet = new Set(prev)
      newSet.add(alertId)
      return newSet
    })
  }

  const executeTerminalCommand = (command) => {
    // Check if command matches any active alert's mitigation playbook
    const trimmedCmd = command.trim()
    let result = { success: false, progress: 0, total: 0, resolved: false, alertDescription: '' }
    
    // We iterate through all alerts and find the first one that matches and isn't fully resolved yet
    for (const alert of alerts) {
      if (resolvedAlertIds.has(alert.alert_id)) continue
      
      const playbookCommands = alert.playbook?.filter(step => step.command).map(s => s.command) || []
      if (playbookCommands.length === 0) continue

      if (playbookCommands.includes(trimmedCmd)) {
        // Find or init the Set of executed commands for this alert
        const currentExecuted = executedCommands[alert.alert_id] || new Set()
        
        // If it's already executed, maybe we still say success but no progress change?
        // Let's just allow it and show current progress.
        const newExecuted = new Set(currentExecuted)
        newExecuted.add(trimmedCmd)
        
        setExecutedCommands(prev => ({ ...prev, [alert.alert_id]: newExecuted }))
        
        result.success = true
        result.progress = newExecuted.size
        result.total = playbookCommands.length
        result.alertDescription = alert.description
        
        if (newExecuted.size >= playbookCommands.length) {
          resolveAlert(alert.alert_id)
          result.resolved = true
        }
        break // Stop at the first matching alert
      }
    }
    
    return result
  }

  return (
    <SOCContext.Provider value={{
      logs, alerts, incidents, simStatus, stats,
      resolvedAlertIds, executedCommands, resolveAlert, executeTerminalCommand
    }}>
      {children}
    </SOCContext.Provider>
  )
}