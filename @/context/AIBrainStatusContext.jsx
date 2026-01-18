'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';

const AIBrainStatusContext = createContext({
  isAvailable: true,
  lastError: null,
  reportFailure: () => {},
  reportSuccess: () => {},
  checkHealth: async () => true,
});

const FAILURE_THRESHOLD = 3;
const RECOVERY_CHECK_INTERVAL = 60000;
const FAILURE_RESET_TIMEOUT = 300000;

export function AIBrainStatusProvider({ children }) {
  const [isAvailable, setIsAvailable] = useState(true);
  const [lastError, setLastError] = useState(null);
  const failureCountRef = useRef(0);
  const lastFailureTimeRef = useRef(null);
  const recoveryIntervalRef = useRef(null);

  const reportFailure = useCallback((error) => {
    failureCountRef.current += 1;
    lastFailureTimeRef.current = Date.now();
    setLastError(error?.message || 'AI Brain unavailable');

    if (failureCountRef.current >= FAILURE_THRESHOLD) {
      setIsAvailable(false);
    }
  }, []);

  const reportSuccess = useCallback(() => {
    failureCountRef.current = 0;
    setLastError(null);
    setIsAvailable(true);
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const response = await fetch('/api/ai-brain-health', {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      
      if (response.ok) {
        reportSuccess();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [reportSuccess]);

  useEffect(() => {
    if (!isAvailable) {
      recoveryIntervalRef.current = setInterval(async () => {
        const healthy = await checkHealth();
        if (healthy) {
          clearInterval(recoveryIntervalRef.current);
        }
      }, RECOVERY_CHECK_INTERVAL);
    }

    return () => {
      if (recoveryIntervalRef.current) {
        clearInterval(recoveryIntervalRef.current);
      }
    };
  }, [isAvailable, checkHealth]);

  useEffect(() => {
    const resetInterval = setInterval(() => {
      if (lastFailureTimeRef.current && 
          Date.now() - lastFailureTimeRef.current > FAILURE_RESET_TIMEOUT) {
        failureCountRef.current = 0;
      }
    }, 60000);

    return () => clearInterval(resetInterval);
  }, []);

  return (
    <AIBrainStatusContext.Provider value={{
      isAvailable,
      lastError,
      reportFailure,
      reportSuccess,
      checkHealth,
    }}>
      {children}
    </AIBrainStatusContext.Provider>
  );
}

export function useAIBrainStatus() {
  return useContext(AIBrainStatusContext);
}

export default AIBrainStatusContext;
