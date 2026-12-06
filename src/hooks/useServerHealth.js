import { useContext } from 'react';
import { HealthContext } from '../context/healthContextValue';

export function useServerHealth() {
  const ctx = useContext(HealthContext);
  if (!ctx) {
    throw new Error('useServerHealth must be used within a HealthProvider');
  }
  return ctx;
}
