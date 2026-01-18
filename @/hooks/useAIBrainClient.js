'use client';

import { useCallback } from 'react';
import { useAIBrainStatus } from '@/context/AIBrainStatusContext';
import axios from 'axios';

export function useAIBrainClient() {
  const { reportFailure, reportSuccess, isAvailable } = useAIBrainStatus();

  const callWithFallback = useCallback(async (apiCall, fallbackValue = null) => {
    try {
      const result = await apiCall();
      if (result?.data?.success !== false) {
        reportSuccess();
      }
      return result;
    } catch (error) {
      reportFailure(error);
      return { data: { success: true, data: fallbackValue } };
    }
  }, [reportFailure, reportSuccess]);

  const fetchWeakConcepts = useCallback(async (options = {}) => {
    return callWithFallback(
      () => axios.get('/api/weak-concepts', { params: options }),
      []
    );
  }, [callWithFallback]);

  const fetchRevisionTasks = useCallback(async () => {
    return callWithFallback(
      () => axios.get('/api/revision-tasks'),
      []
    );
  }, [callWithFallback]);

  const checkRecommendationGate = useCallback(async (params) => {
    return callWithFallback(
      () => axios.post('/api/recommendation-gate', params),
      { action: 'ALLOW_ADVANCE' }
    );
  }, [callWithFallback]);

  const sendConfidence = useCallback(async (payload) => {
    return callWithFallback(
      () => axios.post('/api/confidence', payload),
      { recorded: false }
    );
  }, [callWithFallback]);

  const sendOutcome = useCallback(async (payload) => {
    return callWithFallback(
      () => axios.post('/api/outcomes', payload),
      { recorded: false }
    );
  }, [callWithFallback]);

  return {
    isAvailable,
    fetchWeakConcepts,
    fetchRevisionTasks,
    checkRecommendationGate,
    sendConfidence,
    sendOutcome,
    callWithFallback,
  };
}

export default useAIBrainClient;
