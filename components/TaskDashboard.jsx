'use client';

import { useState, useEffect } from 'react';
import { Plus, CheckCircle2, Clock, Loader2, ListTodo, AlertCircle, LayoutGrid } from 'lucide-react';
import Navbar from './Navbar';
import TaskCard from './TaskCard';
import TaskModal from './TaskModal';
import TaskFilters from './TaskFilters';
import Pagination from './Pagination';
import { useTasks } from '@/hooks/useTasks';

function StatCard({ icon: Icon, label, value, color, loading }) {
  return (
    <div className="card px-5 py-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        {loading ? (
          <div className="h-6 w-12 bg-navy-700 rounded animate-pulse mt-0.5" />
        ) : (
          <p className="text-xl font-bold text-white leading-none mt-0.5">{value ?? '—'}</p>
        )}
      </div>
    </div>
  );
}

function EmptyState({ hasFilters }) {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-navy-800 border border-navy-700/50 flex items-center justify-center mb-4">
        <LayoutGrid size={28} className="text-slate-600" />
      </div>
      <p className="text-slate-300 font-semibold">
        {hasFilters ? 'No matching tasks' : 'No tasks yet'}
      </p>
      <p className="text-slate-500 text-sm mt-1 max-w-xs">
        {hasFilters
          ? 'Try adjusting your filters or search terms'
          : 'Create your first task to get started'}
      </p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="h-4 w-20 bg-navy-700 rounded-full mb-3" />
      <div className="h-4 w-full bg-navy-700 rounded mb-2" />
      <div className="h-3 w-3/4 bg-navy-700/60 rounded mb-4" />
      <div className="h-px bg-navy-700/50 mb-3" />
      <div className="h-3 w-24 bg-navy-700/50 rounded" />
    </div>
  );
}

export default function TaskDashboard({ user }) {
  const { tasks, pagination, filters, loading, error, createTask, updateTask, deleteTask, updateFilters } = useTasks();
  const [modal, setModal] = useState({ open: false, mode: 'create', task: null });
  const [stats, setStats] = useState(null);

  // Fetch stats (count by status)
  useEffect(() => {
    async function fetchStats() {
      try {
        const [all, todo, inProgress, completed] = await Promise.all([
          fetch('/api/tasks?limit=1').then((r) => r.json()),
          fetch('/api/tasks?limit=1&status=todo').then((r) => r.json()),
          fetch('/api/tasks?limit=1&status=in-progress').then((r) => r.json()),
          fetch('/api/tasks?limit=1&status=completed').then((r) => r.json()),
        ]);
        setStats({
          total: all.data?.pagination?.total ?? 0,
          todo: todo.data?.pagination?.total ?? 0,
          inProgress: inProgress.data?.pagination?.total ?? 0,
          completed: completed.data?.pagination?.total ?? 0,
        });
      } catch {}
    }
    fetchStats();
  }, [tasks]); // Refresh stats when tasks change

  function openCreateModal() {
    setModal({ open: true, mode: 'create', task: null });
  }

  function openEditModal(task) {
    setModal({ open: true, mode: 'edit', task });
  }

  function closeModal() {
    setModal({ open: false, mode: 'create', task: null });
  }

  async function handleSave(savedTask) {
    closeModal();
    // useTasks auto-refetches on filter change; trigger a soft refetch
    updateFilters({ page: filters.page });
  }

  async function handleDelete(id) {
    await deleteTask(id);
  }

  const hasActiveFilters = filters.status || filters.search;

  return (
    <>
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Page header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">
              My Tasks
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Manage and track all your work in one place
            </p>
          </div>
          <button onClick={openCreateModal} className="btn-primary flex items-center gap-2 shrink-0">
            <Plus size={16} />
            <span className="hidden sm:inline">New Task</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <StatCard icon={ListTodo} label="Total Tasks" value={stats?.total} color="bg-sky-500/15 text-sky-400" loading={!stats} />
          <StatCard icon={Clock} label="To Do" value={stats?.todo} color="bg-slate-700/60 text-slate-400" loading={!stats} />
          <StatCard icon={Loader2} label="In Progress" value={stats?.inProgress} color="bg-amber-500/15 text-amber-400" loading={!stats} />
          <StatCard icon={CheckCircle2} label="Completed" value={stats?.completed} color="bg-emerald-500/15 text-emerald-400" loading={!stats} />
        </div>

        {/* Filters */}
        <div className="mb-6">
          <TaskFilters filters={filters} onChange={updateFilters} />
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Task grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8 min-h-[200px]">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          ) : tasks.length === 0 ? (
            <EmptyState hasFilters={!!hasActiveFilters} />
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task._id || task.id}
                task={task}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <Pagination
            pagination={pagination}
            onPageChange={(page) => updateFilters({ page })}
          />
        )}
      </main>

      {/* Modal */}
      {modal.open && (
        <TaskModal
          mode={modal.mode}
          task={modal.task}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
    </>
  );
}
