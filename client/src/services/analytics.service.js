import api from './api';

/**
 * LifeLink Command Center & Analytics API Client
 */
export const analyticsService = {
  /**
   * Fetch Command Center summary KPIs
   */
  getDashboardSummary: async () => {
    const res = await api.get('/analytics/dashboard');
    return res.data;
  },

  /**
   * Fetch Emergency analytics & distributions
   * @param {Object} params { from, to, severity, status }
   */
  getEmergencyAnalytics: async (params = {}) => {
    const res = await api.get('/analytics/emergencies', { params });
    return res.data;
  },

  /**
   * Fetch Relief Request analytics & distributions
   * @param {Object} params { from, to }
   */
  getReliefRequestAnalytics: async (params = {}) => {
    const res = await api.get('/analytics/relief-requests', { params });
    return res.data;
  },

  /**
   * Fetch Volunteer availability & skills distributions
   */
  getVolunteerAnalytics: async () => {
    const res = await api.get('/analytics/volunteers');
    return res.data;
  },

  /**
   * Fetch Resource inventory analytics & low-stock alerts
   */
  getResourceAnalytics: async () => {
    const res = await api.get('/analytics/resources');
    return res.data;
  },

  /**
   * Fetch Relief Center capacity analytics & capacity alerts
   */
  getReliefCenterAnalytics: async () => {
    const res = await api.get('/analytics/relief-centers');
    return res.data;
  },

  /**
   * Fetch unified chronological activity audit timeline
   * @param {Object} params { page, limit }
   */
  getActivityTimeline: async (params = { page: 1, limit: 20 }) => {
    const res = await api.get('/analytics/activity', { params });
    return res.data;
  },

  /**
   * Fetch bundled geospatial map entities
   */
  getMapEntities: async (params = {}) => {
    const res = await api.get('/analytics/map-entities', { params });
    return res.data;
  }
};

export default analyticsService;
