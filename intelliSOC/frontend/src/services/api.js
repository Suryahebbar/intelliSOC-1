/**
 * API Service - HTTP client for backend communication
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  async get(endpoint) {
    const response = await fetch(`${this.baseUrl}${endpoint}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  async post(endpoint, data) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  // Simulation endpoints
  async getAttackProfiles() {
    return this.get('/simulate/profiles');
  }

  async startSimulation(attackType, speed = 1.0) {
    return this.post('/simulate/start', { attack_type: attackType, speed });
  }

  async startCombo(attackTypes, speed = 1.0) {
    return this.post('/simulate/start-combo', { attack_types: attackTypes, speed });
  }

  async stopSimulation() {
    return this.post('/simulate/stop', {});
  }

  async pauseSimulation() {
    return this.post('/simulate/pause', {});
  }

  async resumeSimulation() {
    return this.post('/simulate/resume', {});
  }

  async updateSpeed(speed) {
    return this.post('/simulate/speed', { speed });
  }

  async getSimulationStatus() {
    return this.get('/simulate/status');
  }

  // Alerts
  async getAlerts(limit = 50) {
    return this.get(`/alerts/?limit=${limit}`);
  }

  async clearAlerts() {
    return this.post('/alerts/clear', {});
  }

  // Health check
  async healthCheck() {
    return this.get('/health');
  }
}

export const api = new ApiService();