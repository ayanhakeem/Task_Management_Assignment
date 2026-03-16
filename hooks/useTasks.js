'use client';

import { useState, useCallback, useEffect } from 'react';

const DEFAULT_FILTERS = {
  status: '',
  search: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  limit: 10,
};

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTasks = useCallback(async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      const merged = { ...filters, ...params };
      const query = new URLSearchParams();
      if (merged.page) query.set('page', merged.page);
      if (merged.limit) query.set('limit', merged.limit);
      if (merged.status) query.set('status', merged.status);
      if (merged.search) query.set('search', merged.search);
      if (merged.sortBy) query.set('sortBy', merged.sortBy);
      if (merged.sortOrder) query.set('sortOrder', merged.sortOrder);

      const res = await fetch(`/api/tasks?${query.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Failed to fetch tasks');
        return;
      }

      setTasks(data.data.tasks);
      setPagination(data.data.pagination);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const updateFilters = useCallback((newFilters) => {
    setFilters((prev) => {
      const updated = { ...prev, ...newFilters };
      return updated;
    });
  }, []);

  // Re-fetch when filters change
  useEffect(() => {
    fetchTasks(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const createTask = useCallback(async (taskData) => {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData),
    });
    const data = await res.json();
    if (!res.ok) throw data;
    // Refetch to get accurate pagination
    setFilters((prev) => ({ ...prev, page: 1 }));
    return data.data.task;
  }, []);

  const updateTask = useCallback(async (id, taskData) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData),
    });
    const data = await res.json();
    if (!res.ok) throw data;
    // Update in place for instant UI feedback
    setTasks((prev) =>
      prev.map((t) => (t._id === id || t.id === id ? { ...t, ...data.data.task } : t))
    );
    return data.data.task;
  }, []);

  const deleteTask = useCallback(async (id) => {
    const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw data;
    // Remove from list immediately
    setTasks((prev) => prev.filter((t) => t._id !== id && t.id !== id));
    // Refetch to update pagination counts
    setFilters((prev) => ({ ...prev }));
    return true;
  }, []);

  return {
    tasks,
    pagination,
    filters,
    loading,
    error,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    updateFilters,
    setFilters,
  };
}
