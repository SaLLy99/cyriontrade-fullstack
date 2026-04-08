import { useState, useEffect, useCallback } from 'react';

export const useFetchChartData = (fetchFunction, params) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    const controller = new AbortController();
    try {
      setLoading(true);
      setError(null);
      const result = await fetchFunction(params, { signal: controller.signal });
      setData(result);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
    return () => controller.abort();
  }, [fetchFunction, params]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return { data, loading, error, retry: loadData };
};