import PropTypes from 'prop-types';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createApiClient } from '../api/client.js';

const AuthContext = createContext(null);

/**
 * Stores auth state, token lifecycle helpers, and the shared API client.
 * @param {{children: import('react').ReactNode}} props Component props.
 * @returns {JSX.Element}
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const apiRef = useRef(createApiClient());
  const tokenRef = useRef('');

  function applySession(nextToken, nextUser) {
    tokenRef.current = nextToken || '';
    setToken(nextToken || '');
    setUser(nextUser || null);
  }

  /**
   * Clears the current auth session client-side.
   * @returns {void}
   */
  function clearSession() {
    applySession('', null);
  }

  /**
   * Refreshes the access token using the server-side refresh cookie.
   * @returns {Promise<object | null>}
   */
  async function refreshToken() {
    try {
      const response = await apiRef.current.post('/api/auth/refresh');
      applySession(response.data.accessToken, response.data.user);
      return response.data;
    } catch (error) {
      clearSession();
      return null;
    }
  }

  useEffect(() => {
    const requestInterceptor = apiRef.current.interceptors.request.use((config) => {
      if (tokenRef.current) {
        config.headers.Authorization = `Bearer ${tokenRef.current}`;
      }

      return config;
    });

    const responseInterceptor = apiRef.current.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest?._retry && !originalRequest?.url?.includes('/auth/refresh')) {
          originalRequest._retry = true;
          const refreshedSession = await refreshToken();

          if (refreshedSession?.accessToken) {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${refreshedSession.accessToken}`;
            return apiRef.current(originalRequest);
          }
        }

        if (error.response?.status === 401) {
          clearSession();
        }

        throw error;
      }
    );

    return () => {
      apiRef.current.interceptors.request.eject(requestInterceptor);
      apiRef.current.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  useEffect(() => {
    refreshToken().finally(() => setLoading(false));
  }, []);

  /**
   * Logs a user in with username and password credentials.
   * @param {{username:string,password:string}} credentials Login payload.
   * @returns {Promise<object>}
   */
  async function login(credentials) {
    const response = await apiRef.current.post('/api/auth/login', credentials);
    applySession(response.data.accessToken, response.data.user);
    return response.data.user;
  }

  /**
   * Logs out the current user and clears local state.
   * @returns {Promise<void>}
   */
  async function logout() {
    try {
      if (token) {
        await apiRef.current.post('/api/auth/logout');
      }
    } finally {
      clearSession();
    }
  }

  return (
    <AuthContext.Provider value={{ api: apiRef.current, login, logout, refreshToken, token, user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * Reads the shared auth context.
 * @returns {object}
 */
export function useAuth() {
  return useContext(AuthContext);
}
