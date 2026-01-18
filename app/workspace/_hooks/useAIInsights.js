import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

/**
 * useAIInsights - Fetches AI recommendations and weak concepts
 * 
 * IMPORTANT: This hook fetches data ONCE on mount.
 * The limit option is stable - changing it won't trigger refetch.
 * Use refetch() to manually refresh data.
 */
export const useAIInsights = (options = { limit: 3 }) => {
  const [data, setData] = useState({
    recommendations: [],
    weakConcepts: [],
    loading: true,
    error: null,
  });

  // Use ref to store options to prevent re-fetching on every render
  const optionsRef = useRef(options);
  const hasFetchedRef = useRef(false);

  const fetchInsights = useCallback(async () => {
    // Prevent duplicate fetches
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    try {
      const [recResponse, weakResponse] = await Promise.all([
        axios.get('/api/recommendations', { 
          params: { limit: optionsRef.current.limit },
          timeout: 10000,
        }),
        axios.get('/api/weak-concepts', { 
          params: { limit: optionsRef.current.limit },
          timeout: 10000,
        }),
      ]);

      setData({
        recommendations: recResponse.data?.data || [],
        weakConcepts: weakResponse.data?.data?.weakConcepts || [],
        loading: false,
        error: null,
      });
    } catch (err) {
      setData(prev => ({
        ...prev,
        loading: false,
        error: 'Failed to load AI insights',
      }));
    }
  }, []);

  // Manual refetch function
  const refetch = useCallback(() => {
    hasFetchedRef.current = false;
    setData(prev => ({ ...prev, loading: true, error: null }));
    fetchInsights();
  }, [fetchInsights]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  // Derive Adaptation Mode from server data
  // NOTE: This is a UI-only derivation, not intelligence calculation
  const getAdaptationMode = useCallback(() => {
    const { weakConcepts, recommendations } = data;
    const weakCount = weakConcepts.length;

    if (weakCount >= 3) return { mode: 'Reinforcement', color: 'text-amber-500' };
    if (weakCount > 0) return { mode: 'Balanced', color: 'text-blue-500' };
    if (recommendations.length > 0) return { mode: 'Accelerated', color: 'text-emerald-500' };

    return { mode: 'Standard', color: 'text-slate-500' };
  }, [data]);

  const getPrimaryAction = useCallback(() => {
    const { weakConcepts, recommendations } = data;
    if (weakConcepts.length >= 3) return 'REVISE';
    if (recommendations.length > 0) return 'ADVANCE';
    return 'EXPLORE';
  }, [data]);

  return {
    ...data,
    adaptationMode: getAdaptationMode(),
    primaryAction: getPrimaryAction(),
    refetch,
  };
};
