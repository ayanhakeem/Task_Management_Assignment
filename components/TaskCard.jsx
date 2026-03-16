'use client';

import { useState } from 'react';
import { Pencil, Trash2, Clock, CheckCircle2, Circle, Loader2 } from 'lucide-react';

const STATUS_CONFIG = {
  'todo': {
    label: 'To Do',
    className: 'badge-todo',
    icon: Circle,
    dot: 'bg-slate-400',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'badge-in-progress',
    icon: Loader2,
    dot: 'bg-amber-400',
    spin: true,
  },
  'completed': {
    label: 'Completed',
    className: 'badge-completed',
    icon: CheckCircle2,
    dot: 'bg-emerald-400',
  },
};

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskCard({ task, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const config = STATUS_CONFIG[task.status] || STATUS_CONFIG['todo'];
  const StatusIcon = config.icon;

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(task._id || task.id);
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  }

  const descPreview = task.description
    ? task.description.length > 100
      ? task.description.slice(0, 100) + '…'
      : task.description
    : null;

  return (
    <div className="task-card card p-5 transition-all duration-200 group relative overflow-hidden">
      {/* Status indicator strip */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-0.5 ${
          task.status === 'completed' ? 'bg-emerald-500' :
          task.status === 'in-progress' ? 'bg-amber-500' : 'bg-slate-600'
        }`}
      />

      <div className="flex items-start justify-between gap-3">
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 mb-2">
            <span className={config.className}>
              <span className={`w-1.5 h-1.5 rounded-full ${config.dot} ${config.spin ? 'animate-pulse' : ''}`} />
              {config.label}
            </span>
          </div>
          <h3 className="font-semibold text-slate-100 text-sm leading-snug mb-1.5 line-clamp-2 group-hover:text-white transition-colors">
            {task.title}
          </h3>
          {descPreview && (
            <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{descPreview}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-400 hover:bg-sky-500/10 transition-all"
            aria-label="Edit task"
            title="Edit task"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => setShowConfirm(true)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
            aria-label="Delete task"
            title="Delete task"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-navy-700/50 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Clock size={11} />
          <span>{formatDate(task.createdAt)}</span>
        </div>
        {task.status === 'completed' && (
          <CheckCircle2 size={13} className="text-emerald-500" />
        )}
      </div>

      {/* Delete confirm overlay */}
      {showConfirm && (
        <div className="absolute inset-0 bg-navy-900/95 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center gap-3 p-4 animate-fade-in">
          <Trash2 size={20} className="text-rose-400" />
          <p className="text-sm font-medium text-slate-200 text-center">Delete this task?</p>
          <p className="text-xs text-slate-500 text-center line-clamp-1">&ldquo;{task.title}&rdquo;</p>
          <div className="flex gap-2 mt-1">
            <button
              onClick={() => setShowConfirm(false)}
              className="btn-secondary text-xs px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 border border-rose-500/30 transition-all disabled:opacity-50 flex items-center gap-1.5"
            >
              {deleting ? <div className="spinner" style={{ width: 12, height: 12 }} /> : <Trash2 size={12} />}
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
