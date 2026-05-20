import { useState, useEffect } from 'react'

const ATTACK_BRIEFINGS = {
  brute_force: {
    title: 'Brute Force Attack',
    icon: '🔐',
    tagline: 'Credential Stuffing via Repeated Authentication',
    story: [
      'An attacker has identified your SSH service running on port 22.',
      'They begin with a port scan — silent, methodical, probing for open doors.',
      'Then the first login attempt. Wrong password. Then another. And another.',
      'Twenty attempts per second. A hundred. A thousand. Each one a key tried in a lock.',
      'The system logs fill up. Failed. Failed. Failed.',
      'Then — silence. One attempt succeeds.',
      'The attacker is inside. What happens next depends on how fast you respond.',
    ],
    timeline: [
      { phase: 'Reconnaissance', duration: '0–10s', desc: 'Port scan, service fingerprinting', color: '#3b82f6' },
      { phase: 'Brute Force',    duration: '10–50s', desc: '20–30 failed SSH login attempts', color: '#f59e0b' },
      { phase: 'Compromise',     duration: '50–52s', desc: 'Successful login after repeated failures', color: '#ef4444' },
      { phase: 'Post-Exploit',   duration: '52–60s', desc: 'Command execution, lateral prep', color: '#7c3aed' },
    ],
    normalLogsCount: 2,
    threat_start_msg: 'Failed login attempts detected from single IP'
  },
  c2_beacon: {
    title: 'C2 Beaconing',
    icon: '📡',
    tagline: 'Command & Control Communication Pattern',
    story: [
      'A user opened an email attachment three days ago. Nothing seemed wrong.',
      'But deep in memory, a small process woke up. Waiting.',
      'Every 30 seconds, it sends a tiny HTTPS packet — 200 bytes — to a domain that looks legitimate.',
      'The C2 server receives it. Alive. Waiting for orders.',
      'From the network, it looks like normal web traffic. Same user-agent. Same port.',
      'But the pattern never lies. Regular. Rhythmic. Machine-like.',
      'Your endpoint is not yours anymore.',
    ],
    timeline: [
      { phase: 'Initial Infection', duration: '0–5s',   desc: 'Malware drops, registry persistence set', color: '#ef4444' },
      { phase: 'First Contact',     duration: '5–10s',   desc: 'C2 server initial check-in', color: '#f59e0b' },
      { phase: 'Beaconing',         duration: '10–110s', desc: 'Periodic 30s beacon intervals', color: '#f97316' },
      { phase: 'Command Exec',      duration: '70–120s', desc: 'C2 sends encoded PowerShell commands', color: '#7c3aed' },
    ],
    normalLogsCount: 1,
    threat_start_msg: 'Periodic beacon pattern detected to external IP'
  },
  lateral_movement: {
    title: 'Lateral Movement',
    icon: '🕸️',
    tagline: 'Internal Network Spread After Compromise',
    story: [
      'One workstation is compromised. But the attacker wants more.',
      'They scan the internal network. Who else is here? What services are running?',
      'LSASS memory is accessed. Credentials extracted from RAM.',
      'Now armed with stolen passwords, they move — SMB connections to adjacent hosts.',
      'Each hop gives them more access, more credentials, more reach.',
      'They\'re heading toward the Domain Controller.',
      'Every second they move unchallenged, your blast radius grows.',
    ],
    timeline: [
      { phase: 'Internal Recon',   duration: '0–15s',  desc: 'SMB scan, LDAP queries, net view', color: '#3b82f6' },
      { phase: 'Credential Dump',  duration: '15–30s', desc: 'LSASS access, SAM database read', color: '#ef4444' },
      { phase: 'First Hop',        duration: '30–45s', desc: 'PsExec to first target host', color: '#f59e0b' },
      { phase: 'Second Hop',       duration: '45–60s', desc: 'WMI movement to second host', color: '#f97316' },
      { phase: 'DC Access',        duration: '60–75s', desc: 'Domain Controller compromise, DCSync', color: '#7c3aed' },
      { phase: 'Persistence',      duration: '75–90s', desc: 'Scheduled tasks on all hosts', color: '#6b7280' },
    ],
    normalLogsCount: 3,
    threat_start_msg: 'LSASS memory access detected — credential dumping in progress'
  },
  data_exfiltration: {
    title: 'Data Exfiltration',
    icon: '💎',
    tagline: 'Sensitive Data Theft via Covert Channel',
    story: [
      'They have been inside for hours. Patient. Watching.',
      'Now they move to the objective — your data.',
      'Bulk file access. Customer records. Financial reports. Everything valuable.',
      'A 150MB archive quietly assembled in a temp folder.',
      'Then an HTTPS connection to a domain registered last week.',
      'The data flows out in chunks — small enough to avoid DLP thresholds.',
      'By the time the last byte leaves, the archive is deleted. Logs cleared.',
      'The evidence is gone. But your data is not.',
    ],
    timeline: [
      { phase: 'Discovery',    duration: '0–15s',  desc: 'Bulk file access, database queries', color: '#3b82f6' },
      { phase: 'Staging',      duration: '15–30s', desc: 'Archive creation, compression', color: '#f59e0b' },
      { phase: 'Exfiltration', duration: '30–75s', desc: '150MB sent in 15 HTTPS chunks', color: '#ef4444' },
      { phase: 'Cleanup',      duration: '75–90s', desc: 'Archive deleted, event logs cleared', color: '#7c3aed' },
    ],
    normalLogsCount: 2,
    threat_start_msg: 'Large outbound data transfer detected to unknown external IP'
  },
  demo: {
    title: 'Multi-Attack Demo',
    icon: '🎬',
    tagline: 'Simultaneous Brute Force + C2 Beaconing + False Positive',
    story: [
      'Three things are happening at once on your network.',
      'An attacker is hammering your SSH service with credential stuffing.',
      'Simultaneously, an infected host is beaconing to a C2 server every 30 seconds.',
      'And your backup system just triggered a DLP alert — but that one is legitimate.',
      'This is the reality of modern SOC work: noise, real threats, and false positives all at once.',
      'Your job is to correlate signals across layers and separate the real from the benign.',
      'Watch how cross-layer correlation identifies true incidents with high confidence.',
    ],
    timeline: [
      { phase: 'Brute Force Begins',  duration: '0–60s',   desc: 'SSH credential stuffing from 192.168.1.100', color: '#ef4444' },
      { phase: 'C2 Beaconing',        duration: '0–120s',  desc: 'Periodic check-ins from infected host', color: '#f97316' },
      { phase: 'False Positive',      duration: '20–80s',  desc: 'Admin backup job — looks like exfil', color: '#f59e0b' },
      { phase: 'Cross-Layer Alert',   duration: '30s+',    desc: 'Correlation engine fires high-confidence incident', color: '#7c3aed' },
    ],
    normalLogsCount: 3,
    threat_start_msg: 'Multiple simultaneous attack vectors detected'
  }
}

function TypewriterText({ text, speed = 30, onDone }) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    setDisplayed('')
    setDone(false)
    let i = 0
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1))
        i++
      } else {
        clearInterval(interval)
        setDone(true)
        onDone?.()
      }
    }, speed)
    return () => clearInterval(interval)
  }, [text, speed])

  return (
    <span>
      {displayed}
      {!done && <span className="briefing-cursor">|</span>}
    </span>
  )
}

function AttackBriefing({ attackType, profile, onStart }) {
  const [currentLine, setCurrentLine] = useState(0)
  const [allDone, setAllDone] = useState(false)
  const [showTimeline, setShowTimeline] = useState(false)
  const [showStart, setShowStart] = useState(false)

  const briefing = ATTACK_BRIEFINGS[attackType] || ATTACK_BRIEFINGS['brute_force']
  const lines = briefing.story

  const handleLineDone = () => {
    if (currentLine < lines.length - 1) {
      setTimeout(() => setCurrentLine(c => c + 1), 400)
    } else {
      setAllDone(true)
      setTimeout(() => setShowTimeline(true), 500)
      setTimeout(() => setShowStart(true), 1200)
    }
  }

  const skipAll = () => {
    setCurrentLine(lines.length - 1)
    setAllDone(true)
    setShowTimeline(true)
    setShowStart(true)
  }

  return (
    <div className="briefing-overlay">
      <div className="briefing-container">

        {/* Header */}
        <div className="briefing-header">
          <span className="briefing-icon">{briefing.icon}</span>
          <div>
            <h1 className="briefing-title">{briefing.title}</h1>
            <p className="briefing-tagline">{briefing.tagline}</p>
          </div>
          <div className="briefing-mitre">
            <span className="mitre-id">{profile?.mitre?.id}</span>
            <span className="mitre-tactic">{profile?.mitre?.tactic}</span>
          </div>
        </div>

        {/* Story Lines */}
        <div className="briefing-story">
          {lines.slice(0, currentLine + 1).map((line, idx) => (
            <div
              key={idx}
              className={`briefing-line ${idx < currentLine ? 'done' : 'active'}`}
            >
              <span className="briefing-line-marker">
                {idx < currentLine ? '✓' : '▶'}
              </span>
              {idx < currentLine ? (
                <span className="briefing-line-text done">{line}</span>
              ) : (
                <span className="briefing-line-text">
                  <TypewriterText
                    text={line}
                    speed={25}
                    onDone={handleLineDone}
                  />
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Attack Timeline */}
        {showTimeline && (
          <div className="briefing-timeline">
            <h3 className="briefing-section-title">⏱ Attack Timeline</h3>
            <div className="briefing-timeline-steps">
              {briefing.timeline.map((step, idx) => (
                <div
                  key={idx}
                  className="briefing-timeline-step"
                  style={{ animationDelay: `${idx * 0.15}s` }}
                >
                  <div
                    className="briefing-timeline-dot"
                    style={{ background: step.color }}
                  />
                  <div className="briefing-timeline-content">
                    <div className="briefing-timeline-phase" style={{ color: step.color }}>
                      {step.phase}
                    </div>
                    <div className="briefing-timeline-duration">{step.duration}</div>
                    <div className="briefing-timeline-desc">{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Layer Info */}
        {showTimeline && profile?.indicators && (
          <div className="briefing-indicators">
            <h3 className="briefing-section-title">🚩 What to Watch For</h3>
            <div className="briefing-indicators-list">
              {profile.indicators.map((ind, idx) => (
                <div key={idx} className="briefing-indicator-item">
                  <span className="briefing-indicator-dot" />
                  {ind}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="briefing-actions">
          {!allDone && (
            <button className="briefing-skip-btn" onClick={skipAll}>
              Skip Intro ⏭
            </button>
          )}
          {showStart && (
            <button className="briefing-start-btn" onClick={onStart}>
              ⚡ Begin Simulation
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default AttackBriefing
export { ATTACK_BRIEFINGS }