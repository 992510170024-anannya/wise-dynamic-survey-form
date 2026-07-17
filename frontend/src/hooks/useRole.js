import { useAuth } from '../contexts/AuthContext.jsx';

/**
 * Returns convenience role booleans for route guards and UI states.
 * @returns {{isRB:boolean,isNR:boolean,isWS:boolean}}
 */
export function useRole() {
  const { user } = useAuth();

  return {
    isRB: user?.roleLevel === 'RB',
    isNR: user?.roleLevel === 'NR',
    isWS: user?.roleLevel === 'WS',
  };
}
