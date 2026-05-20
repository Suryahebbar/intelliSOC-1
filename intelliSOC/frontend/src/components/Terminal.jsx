import { useState, useRef, useEffect } from 'react'
import { useSOC } from '../context/useSOC'
import './simulation/Simulation.css'

export default function Terminal({ isOpen, onClose }) {
  const { executeTerminalCommand } = useSOC()
  const [history, setHistory] = useState([
    { type: 'system', text: 'IntelliSOC Command Terminal v2.1.0' },
    { type: 'system', text: 'Type mitigation commands here. Press Enter to execute.' }
  ])
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef(null)
  const bodyRef = useRef(null)

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [history])

  if (!isOpen) return null

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      const cmd = inputValue.trim()
      setHistory(prev => [...prev, { type: 'input', text: cmd }])
      setInputValue('')

      // Process command
      setTimeout(() => {
        const result = executeTerminalCommand(cmd)
        if (result.success) {
          if (result.resolved) {
            setHistory(prev => [
              ...prev, 
              { type: 'success', text: `Success: Command accepted. Step ${result.progress} of ${result.total} complete.` },
              { type: 'success', text: `MITIGATION COMPLETE: ${result.alertDescription} has been resolved.` },
              { type: 'system', text: 'Suggestion: Review comprehensive logs and ensure all secondary persistence mechanisms are cleared.' }
            ])
          } else {
            setHistory(prev => [...prev, { type: 'success', text: `Success: Command accepted. Step ${result.progress} of ${result.total} complete.` }])
          }
        } else {
          setHistory(prev => [...prev, { type: 'error', text: `Error: Command executed but no active threat was mitigated by '${cmd}'.` }])
        }
      }, 600)
    }
  }

  return (
    <div className="terminal-overlay" onClick={onClose}>
      <div className="terminal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="terminal-header">
          <span>&gt;_ Security Terminal</span>
          <button className="terminal-close" onClick={onClose}>×</button>
        </div>
        <div className="terminal-body" ref={bodyRef} onClick={() => inputRef.current?.focus()}>
          {history.map((line, idx) => (
            <div key={idx} className={`terminal-line ${line.type}`}>
              {line.type === 'input' && <span className="terminal-prompt">SOC:\&gt; </span>}
              <span style={{ 
                color: line.type === 'success' ? '#10b981' : 
                       line.type === 'error' ? '#ef4444' : 
                       line.type === 'system' ? '#3b82f6' : '#fff' 
              }}>
                {line.text}
              </span>
            </div>
          ))}
          <div className="terminal-input-line">
            <span className="terminal-prompt">SOC:\&gt;</span>
            <input
              ref={inputRef}
              type="text"
              className="terminal-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck="false"
              autoComplete="off"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
