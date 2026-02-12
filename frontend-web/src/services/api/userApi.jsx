import apiClient from './apiClient';

export const userApi = {
  // Get all users (admin)
  getUsers: async (params) => {
    return apiClient.get('/users', { params });
  },

  // Get user by ID
  getUserById: async (id) => {
    return apiClient.get(`/users/${id}`);
  },

  // Update user
  updateUser: async (id, data) => {
    return apiClient.put(`/users/${id}`, data);
  },

  // Delete user (admin)
  deleteUser: async (id) => {
    return apiClient.delete(`/users/${id}`);
  },

  // Get user preferences
  getPreferences: async () => {
    return apiClient.get('/users/preferences');
  },

  // Update user preferences
  updatePreferences: async (data) => {
    return apiClient.put('/users/preferences', data);
  },

  // Get user statistics
  getStats: async () => {
    return apiClient.get('/users/stats');
  },
};

export default userApi;