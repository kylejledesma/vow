import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { Card, LoadingState, ErrorState, EmptyState, Chip, PrimaryButton } from '../components/Common';
import type { Task, Person } from '../types';

export function Tasks() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [showAssign, setShowAssign] = useState(false);

  const tasks = useQuery({ queryKey: ['tasks'], queryFn: () => api.get<Task[]>('/tasks') });

  async function toggleDone(task: Task) {
    await api.patch(`/tasks/${task.id}`, { done: !task.done });
    qc.invalidateQueries({ queryKey: ['tasks'] });
  }

  const open = (tasks.data ?? []).filter((t) => !t.done).length;

  return (
    <div className="px-5 pt-6 pb-4">
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-display text-[32px]">Tasks</h1>
        {me?.member.isAdmin && (
          <button
            onClick={() => setShowAssign(true)}
            className="text-accent font-semibold text-sm min-h-[44px] px-2"
          >
            + Assign task
          </button>
        )}
      </div>
      <p className="text-sm text-muted mb-5">
        {me?.member.isAdmin ? `All assignments · ${open} open` : `${open} open`}
      </p>

      {tasks.isLoading && <LoadingState />}
      {tasks.isError && <ErrorState message="Couldn't load tasks." />}
      {tasks.data && tasks.data.length === 0 && (
        <EmptyState title="No tasks yet" body="Tasks assigned to you will show up here." />
      )}

      <div className="flex flex-col gap-3">
        {tasks.data?.map((t) => (
          <Card key={t.id} className="flex items-start gap-3">
            <button
              role="checkbox"
              aria-checked={t.done}
              aria-label={t.title}
              onClick={() => toggleDone(t)}
              className={`w-6 h-6 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center ${
                t.done ? 'bg-accent border-accent text-white' : 'border-line-strong'
              }`}
            >
              {t.done && '✓'}
            </button>
            <div>
              <p className={`font-semibold ${t.done ? 'line-through text-muted' : ''}`}>{t.title}</p>
              <p className="text-sm text-muted">
                {t.assigneeName ?? 'You'}
                {t.dueDate ? ` · due ${new Date(t.dueDate + 'T00:00:00').toLocaleDateString()}` : ''}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {showAssign && <AssignTaskSheet onClose={() => setShowAssign(false)} />}
    </div>
  );
}

function AssignTaskSheet({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const people = useQuery({ queryKey: ['people'], queryFn: () => api.get<Person[]>('/people') });
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    try {
      await api.post('/tasks', { title, dueDate: dueDate || undefined, assigneeId });
      await qc.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-end z-40" onClick={onClose}>
      <div
        className="bg-bg w-full max-w-[480px] mx-auto rounded-t-2xl px-5 pt-5 pb-[calc(1.25rem+var(--safe-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-semibold mb-4">Assign task</h2>
        <label htmlFor="task-title" className="text-sm font-medium mb-2 block">Title</label>
        <input
          id="task-title"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-4"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label htmlFor="task-due" className="text-sm font-medium mb-2 block">Due date (optional)</label>
        <input
          id="task-due"
          type="date"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-4"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <p className="text-sm font-medium mb-2">Assignee</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {people.data?.map((p) => (
            <Chip key={p.id} selected={assigneeId === p.id} onClick={() => setAssigneeId(p.id)}>
              {p.displayName}
            </Chip>
          ))}
        </div>
        <PrimaryButton onClick={submit} disabled={!title.trim() || !assigneeId || submitting}>
          {submitting ? 'Assigning…' : 'Assign task'}
        </PrimaryButton>
      </div>
    </div>
  );
}
