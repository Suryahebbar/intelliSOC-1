import { useMemo } from 'react';
import { ReactFlow, Background, Controls, MarkerType } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useSOC } from '../context/useSOC';

export default function NetworkAttackGraph() {
  const { logs, alerts } = useSOC();

  const { nodes, edges } = useMemo(() => {
    const newNodes = [];
    const newEdges = [];
    
    // Core Node: Local System
    newNodes.push({
      id: 'local-system',
      position: { x: 400, y: 150 },
      data: { label: '🛡️ Local System (127.0.0.1)' },
      style: { 
        background: 'var(--bg-card)', 
        color: '#fff', 
        border: '2px solid var(--primary)', 
        borderRadius: '8px', 
        padding: '15px',
        fontWeight: 'bold',
        boxShadow: '0 0 15px rgba(56, 189, 248, 0.3)'
      }
    });

    const activeAttackers = new Set(alerts.map(a => a.source_ip).filter(Boolean));
    const processedIPs = new Set();
    const processedEvents = new Set();
    
    let yOffsetNetwork = 50;
    let yOffsetEndpoint = 50;

    // Map network layer sources
    logs.filter(l => l.layer === 'network').forEach(log => {
      const src = log.src_ip || log.source;
      if (!src || processedIPs.has(src) || src === '127.0.0.1') return;
      processedIPs.add(src);

      const isAttacker = activeAttackers.has(src) || log.severity === 'high' || log.severity === 'critical';
      const color = isAttacker ? 'var(--danger)' : 'var(--info)';
      
      newNodes.push({
        id: `ip-${src}`,
        position: { x: 50, y: yOffsetNetwork },
        data: { label: `🌐 ${src}` },
        style: { 
          background: isAttacker ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-panel)', 
          color: '#fff', 
          border: `2px solid ${color}`, 
          borderRadius: '8px', 
          padding: '10px' 
        }
      });

      newEdges.push({
        id: `edge-${src}-local`,
        source: `ip-${src}`,
        target: 'local-system',
        animated: true,
        style: { stroke: color, strokeWidth: isAttacker ? 3 : 1 },
        markerEnd: { type: MarkerType.ArrowClosed, color: color }
      });
      
      yOffsetNetwork += 80;
    });

    // Map endpoint events
    logs.filter(l => l.layer === 'endpoint').forEach(log => {
      const eventKey = log.attack_type || log.event_id || 'system_event';
      const evtId = `${eventKey}-${log.user || 'sys'}`
      if (processedEvents.has(evtId)) return;
      processedEvents.add(evtId);

      const isAlert = log.severity === 'critical' || log.severity === 'high' || log.attack_type;
      const color = isAlert ? 'var(--danger)' : 'var(--success)';
      const label = log.attack_type ? log.attack_type.replace('_', ' ').toUpperCase() : `Event ${log.event_id || 'Log'}`;

      newNodes.push({
        id: `evt-${evtId}`,
        position: { x: 750, y: yOffsetEndpoint },
        data: { label: `⚙️ ${label}` },
        style: { 
          background: isAlert ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-panel)', 
          color: '#fff', 
          border: `2px solid ${color}`, 
          borderRadius: '8px', 
          padding: '10px' 
        }
      });

      newEdges.push({
        id: `edge-local-${evtId}`,
        source: 'local-system',
        target: `evt-${evtId}`,
        animated: isAlert,
        style: { stroke: color, strokeWidth: isAlert ? 3 : 1 },
        markerEnd: { type: MarkerType.ArrowClosed, color: color }
      });

      yOffsetEndpoint += 80;
    });

    return { nodes: newNodes, edges: newEdges };
  }, [logs, alerts]);

  return (
    <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', background: 'var(--bg-dark)', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 10, background: 'rgba(0,0,0,0.5)', padding: '5px 10px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
        Live Attack Topology
      </div>
      <ReactFlow nodes={nodes} edges={edges} fitView minZoom={0.5} maxZoom={1.5}>
        <Background color="var(--border-color)" gap={20} />
      </ReactFlow>
    </div>
  );
}
