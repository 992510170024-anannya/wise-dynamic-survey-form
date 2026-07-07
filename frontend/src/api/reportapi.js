/**
 * Report API helpers.
 * @param {import('axios').AxiosInstance} api API client.
 * @returns {object}
 */
export function reportApi(api) {
  return {
    listTemplates: async () => {
      const response = await api.get('/api/reports/templates');
      return response.data.templates || [];
    },
    getTemplateFields: async (templateId) => {
      const response = await api.get(`/api/reports/template/${templateId}/fields`);
      return response.data.fields || [];
    },
    getTemplateWorkshops: async (templateId) => {
      const response = await api.get(`/api/reports/template/${templateId}/workshops`);
      return response.data.workshops || [];
    },
    generate: async (payload) => {
      const response = await api.post('/api/reports/generate', payload);
      return response.data;
    },
    suggestCharts: async (payload) => {
      const response = await api.post('/api/reports/chart-suggestions', payload);
      return response.data;
    },
  };
}