import { useContext } from 'react';
import { GlobalTimerContext } from '../contexts/globalTimerContext';

export function useGlobalTimer() {
  const context = useContext(GlobalTimerContext);
  if (!context) throw new Error('useGlobalTimer debe usarse dentro de GlobalTimerProvider.');
  return context;
}
