import api from './api';

const workspaceService = {
  getAll: async () => {
    const response = await api.get('/workspaces');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/workspaces/${id}`);
    return response.data;
  },

  create: async (workspaceData) => {
    const response = await api.post('/workspaces', workspaceData);
    return response.data;
  },

  update: async (id, workspaceData) => {
    const response = await api.put(`/workspaces/${id}`, workspaceData);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/workspaces/${id}`);
    return response.data;
  },

  inviteMember: async (inviteData) => {
    const response = await api.post('/workspaces/invite', inviteData);
    return response.data;
  },

  getSummary: async (id) => {
    const response = await api.get(`/workspaces/${id}/summary`);
    return response.data;
  },

  addMember: async (id, username) => {
    const response = await api.post(`/workspaces/${id}/members`, { username });
    return response.data;
  },
};

export default workspaceService;