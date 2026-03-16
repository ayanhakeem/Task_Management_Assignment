'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Plus, Save, Loader2 } from 'lucide-react';

const VALID_STATUSES = [
  { value: 'todo', label: 'To Do' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export default function TaskModal({ mode = 'create', task = null, onClose, onSave }) {
  const isEdit = mode === 'edit';

  const [form, setForm] = useState({
    title: isEdit && task ? task.title || '' : '',
    description: isEdit && task ? task.description || '' : '',
    status: isEdit && task ? task.status || 'todo' : 'todo',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const modalRef = useRef(null);
  const firstFocusRef = useRef(null);

  // Focus first input on open
  useEffect(() => {
    const timer = setTimeout(() => firstFocusRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, []);

  // Close on ESC, focus trap
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'Tab') {
        const focusable = modalRef.current?.querySelectorAll(
          'input, textarea, select, button:not([disabled])'
        );
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function validate() {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    else if (form.title.trim().length < 3) errs.title = 'Title must be at least 3 characters';
    else if (form.title.trim().length > 100) errs.title = 'Title cannot exceed 100 characters';
    if (form.description && form.description.trim().length > 1000)
      errs.description = 'Description cannot exceed 1000 characters';
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);

    try {
      let res, data;
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
      };

      if (isEdit) {
        res = await fetch(`/api/tasks/${task._id || task.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          const fieldErrs = {};
          data.errors.forEach((e) => { fieldErrs[e.field] = e.message; });
          setErrors(fieldErrs);
        } else {
          setServerError(data.message || 'Something went wrong');
        }
        return;
      }

      onSave(data.data?.task);
    } catch {
      setServerError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const charCount = form.title.length;
  const descCount = form.description.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm" />

      {/* Modal */}
      <div
        ref={modalRef}
        className="relative w-full max-w-lg card shadow-card-hover border border-navy-600/50 modal-content"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-navy-700/50">
          <div>
            <h2 id="modal-title" className="text-base font-semibold text-white">
              {isEdit ? 'Edit Task' : 'New Task'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEdit ? 'Update task details' : 'Add a task to your workspace'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-navy-700/50 transition-all"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="px-6 py-5 space-y-5">
            {serverError && (
              <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-sm">
                {serverError}
              </div>
            )}

            {/* Title */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="task-title" className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">
                  Title <span className="text-rose-400">*</span>
                </label>
                <span className={`text-xs ${charCount > 90 ? 'text-amber-400' : 'text-slate-600'}`}>
                  {charCount}/100
                </span>
              </div>
              <input
                ref={firstFocusRef}
                id="task-title"
                type="text"
                maxLength={100}
                className={`input-base ${errors.title ? 'border-rose-500/60' : ''}`}
                placeholder="What needs to be done?"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                aria-describedby={errors.title ? 'title-error' : undefined}
                aria-invalid={!!errors.title}
              />
              {errors.title && (
                <p id="title-error" className="mt-1.5 text-xs text-rose-400">{errors.title}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="task-desc" className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">
                  Description
                </label>
                <span className={`text-xs ${descCount > 900 ? 'text-amber-400' : 'text-slate-600'}`}>
                  {descCount}/1000
                </span>
              </div>
              <textarea
                id="task-desc"
                rows={4}
                maxLength={1000}
                className={`input-base resize-none leading-relaxed ${errors.description ? 'border-rose-500/60' : ''}`}
                placeholder="Add more details… (optional)"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                aria-describedby={errors.description ? 'desc-error' : undefined}
                aria-invalid={!!errors.description}
              />
              {errors.description && (
                <p id="desc-error" className="mt-1.5 text-xs text-rose-400">{errors.description}</p>
              )}
            </div>

            {/* Status */}
            <div>
              <label htmlFor="task-status" className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                Status
              </label>
              <select
                id="task-status"
                className="input-base appearance-none cursor-pointer"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {VALID_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-navy-700/50">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
              {loading ? (
                <>
                  <div className="spinner" />
                  <span>{isEdit ? 'Saving…' : 'Creating…'}</span>
                </>
              ) : isEdit ? (
                <>
                  <Save size={14} />
                  <span>Save changes</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <span>Create task</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
