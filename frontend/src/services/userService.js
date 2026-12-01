import api from './api';

const userService = {
  // ===================== ADMIN: USER MANAGEMENT =====================
  getAllUsers: async () => {
    const response = await api.get('/users');
    return response.data;
  },

  createUser: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  // PROJECT_DIRECTOR changes another user's role (PROJECT_DIRECTOR excluded)
  updateUserRole: async (id, role) => {
    const response = await api.put(`/users/${id}/role`, { role });
    return response.data;
  },

  // ===================== SETTINGS =====================
  getMyProfile: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },

  updateMySettings: async (settingsData) => {
    const response = await api.put('/users/me', settingsData);
    return response.data;
  },

  // ===================== INVITATIONS =====================
  getMyInvitations: async () => {
    const response = await api.get('/users/invitations');
    return response.data;
  },

  inviteMember: async (inviteData) => {
    const response = await api.post('/users/invitations', inviteData);
    return response.data;
  },

  acceptInvitation: async (id) => {
    const response = await api.post(`/users/invitations/${id}/accept`);
    return response.data;
  },

  rejectInvitation: async (id) => {
    const response = await api.post(`/users/invitations/${id}/reject`);
    return response.data;
  },
};

export default userService;