import apiClient from './apiClient';

export const tripApi = {
  // Get all trips
  getTrips: async (params) => {
    return apiClient.get('/trips', { params });
  },

  // Get trip by ID
  getTripById: async (id) => {
    return apiClient.get(`/trips/${id}`);
  },

  // Get current user's trips
  getMyTrips: async (params) => {
    return apiClient.get('/trips/my', { params });
  },

  // Create trip
  createTrip: async (data) => {
    return apiClient.post('/trips', data);
  },

  // Update trip
  updateTrip: async (id, data) => {
    return apiClient.put(`/trips/${id}`, data);
  },

  // Delete trip
  deleteTrip: async (id) => {
    return apiClient.delete(`/trips/${id}`);
  },

  // Get trip statistics
  getTripStats: async (params) => {
    return apiClient.get('/trips/stats', { params });
  },

  // Get recent trips
  getRecentTrips: async (limit = 5) => {
    return apiClient.get('/trips/recent', { params: { limit } });
  },
};

export default tripApi;
