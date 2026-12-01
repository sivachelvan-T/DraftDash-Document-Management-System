import api from './api';

const documentService = {
  getAll: async () => {
    const response = await api.get('/documents');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/documents/${id}`);
    return response.data;
  },

  create: async (documentData) => {
    const response = await api.post('/documents', documentData);
    return response.data;
  },

  update: async (id, documentData) => {
    const response = await api.put(`/documents/${id}`, documentData);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/documents/${id}`);
    return response.data;
  },

  submit: async (id) => {
    const response = await api.post(`/documents/${id}/submit`);
    return response.data;
  },

  retract: async (id) => {
    const response = await api.post(`/documents/${id}/retract`);
    return response.data;
  },

  archive: async (id) => {
    const response = await api.post(`/documents/${id}/archive`);
    return response.data;
  },
};

export default documentService;