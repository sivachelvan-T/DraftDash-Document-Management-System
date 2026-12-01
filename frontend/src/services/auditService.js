import api from './api';

const auditService = {
  getAll: async () => {
    const response = await api.get('/audit-logs');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/audit-logs/${id}`);
    return response.data;
  },
};

export default auditService;