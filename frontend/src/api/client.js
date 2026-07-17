import axios from 'axios';

/**
 * Builds the shared API client instance.
 * @returns {import('axios').AxiosInstance}
 */
export function createApiClient() {
  return axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
    withCredentials: true,
  });
}
