import api from './api';

const reviewService = {
  getAll: async () => {
    const response = await api.get('/reviews');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/reviews/${id}`);
    return response.data;
  },

  create: async (reviewData) => {
    const response = await api.post('/reviews', reviewData);
    return response.data;
  },

  // Content creator submits the document's LAST version for review —
  // no version or reviewer selection needed (auto-assigned backend-side).
  submitForReview: async (documentId) => {
    const response = await api.post('/reviews/submit-for-review', { documentId });
    return response.data;
  },

  updateDecision: async (id, decisionData) => {
    const response = await api.put(`/reviews/${id}/decision`, decisionData);
    return response.data;
  },

  getPending: async () => {
    const response = await api.get('/reviews/pending');
    return response.data;
  },

  getAllPending: async () => {
    const response = await api.get('/reviews/all-pending');
    return response.data;
  },

  escalate: async (id, newReviewerId) => {
    const response = await api.post(`/reviews/${id}/escalate`, { newReviewerId });
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/reviews/${id}`);
    return response.data;
  },
};

export default reviewService;