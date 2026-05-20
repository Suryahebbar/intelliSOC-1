import { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function SettingsPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHealth();
  }, []);

  const loadHealth = async () => {
    try {
      const data = await api.healthCheck();
      setHealth(data);
    } catch (err) {
      console.error('Failed to load health:', err);
    } finally {
      setLoading(false);
    }
  };

  const configItems = [
    { label: 'Application Name', value: 'IntelliSOC Native' },
    { label: 'Version', value: '2.0.0-windows' },
    { label: 'Backend Port', value: '8000' },
    { label: 'Frontend Port', value: '5173' },
    { label: 'Database', value: 'MongoDB (Native Service)' },
    { label: 'Alert Bus', value: health?.mode || 'Loading...' },
  ];

  return (
    <div className="settings-page" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Configurations</h1>
        <p style={{ color: 'var(--text-secondary)' }}>System health and environment parameters.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.5rem', color: 'var(--text-primary)' }}>System Settings</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {configItems.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{item.label}</span>
                <span className="mono" style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Ingestion Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Network Sniffer (Scapy)</span>
                <span style={{ color: 'var(--success)', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                   <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)' }}></div> ACTIVE
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Event Log Monitor (Win32)</span>
                <span style={{ color: 'var(--success)', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                   <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)' }}></div> ACTIVE
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Npcap Driver</span>
                <span style={{ color: 'var(--info)', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                   <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--info)' }}></div> DETECTED
                </span>
              </div>
          </div>
          
          <div style={{ marginTop: 'auto', paddingTop: '1.5rem' }}>
            <div style={{ padding: '1rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
               <strong>Note:</strong> Running the terminal as Administrator is required to capture Security logs and full network packets.
            </div>
          </div>
        </div>
      </div>
      
      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Health Check Response</h3>
        <pre className="mono" style={{ padding: '1.5rem', background: '#0b1221', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.8rem', overflowX: 'auto', color: 'var(--success)' }}>
          {JSON.stringify(health, null, 2)}
        </pre>
      </div>
    </div>
  );
}
