/**
 * Template API helpers.
 * @param {import('axios').AxiosInstance} api API client.
 * @returns {object}
 */
export function templateApi(api) {
  return {
    list: () => api.get('/api/templates'),
    get: (id) => api.get(`/api/templates/${id}`),
    create: (payload) => api.post('/api/templates', payload),
    update: (id, payload) => api.put(`/api/templates/${id}`, payload),
    publish: (id) => api.patch(`/api/templates/${id}/publish`),
    assignTargets: (id, payload) => api.post(`/api/templates/${id}/targets`, payload),
  };
}

/**
 * Submission API helpers.
 * @param {import('axios').AxiosInstance} api API client.
 * @returns {object}
 */
export function submissionApi(api) {
  return {
    list: () => api.get('/api/submissions'),
    get: (id) => api.get(`/api/submissions/${id}`),
    assigned: (params) => api.get('/api/submissions/assigned', { params }),
    create: (payload) => api.post('/api/submissions', payload),
    review: (id, payload) => api.put(`/api/submissions/${id}/review`, payload),
  };
}
