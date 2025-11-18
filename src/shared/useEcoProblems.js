import { useCallback, useEffect, useState } from 'react';
import mock from '../mocks/ecoproblems.json';

/*
  Хук возвращает:
    items: array
    loading: boolean
    error: string|null
    reload: function
  В демо хук использует локальные мок-данные.
*/

export default function useEcoProblems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Симуляция загрузки локальных данных
      await new Promise(res => setTimeout(res, 200));
      setItems(Array.isArray(mock) ? mock : []);
    } catch (err) {
      setError(err.message || 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return {
    items,
    loading,
    error,
    reload: fetchItems
  };
}
