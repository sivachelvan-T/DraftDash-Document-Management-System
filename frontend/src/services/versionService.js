import api from './api';

const versionService = {
  getAll: async () => {
    const response = await api.get('/versions');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/versions/${id}`);
    return response.data;
  },

  getByDocument: async (docId) => {
    const response = await api.get(`/versions/document/${docId}`);
    return response.data;
  },

  compare: async (sourceId, targetId) => {
    const response = await api.get('/versions/compare', {
      params: { sourceId, targetId },
    });
    return response.data;
  },

  create: async (versionData) => {
    const response = await api.post('/versions', versionData);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/versions/${id}`);
    return response.data;
  },
};

export default versionService;