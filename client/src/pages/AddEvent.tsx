import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { Chip, PrimaryButton, LoadingState } from '../components/Common';
import type { EventItem, Team } from '../types';

export function AddEvent() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { eventId } = useParams<{ eventId: string }>();
  const isEdit = !!eventId;

  const teams = useQuery({ queryKey: ['teams'], queryFn: () => api.get<Team[]>('/teams') });
  const existing = useQuery({
    queryKey: ['events', 'all'],
    queryFn: () => api.get<{ events: EventItem[] }>('/events?scope=all'),
    enabled: isEdit,
  });
  const eventData = existing.data?.events.find((e) => e.id === eventId);

  const [title, setTitle] = useState('');
  const [day, setDay] = useState('');
  const [startTime, setStartTime] = useState('');
  const [place, setPlace] = useState('');
  const [leadName, setLeadName] = useState('');
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [visibleToAll, setVisibleToAll] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (eventData) {
      setTitle(eventData.title);
      setDay(eventData.day);
      setStartTime(eventData.startTime);
      setPlace(eventData.place);
      setLeadName(eventData.leadName);
      setTeamIds(eventData.teamIds);
      setVisibleToAll(eventData.visibleToAll);
    }
  }, [eventData]);

  if (teams.isLoading || (isEdit && existing.isLoading)) return <LoadingState />;

  const allTeams = teams.data ?? [];
  const canSave = title.trim() && day && startTime.trim();

  function toggleEveryone() {
    setVisibleToAll((v) => !v);
    if (!visibleToAll) setTeamIds([]);
  }
  function toggleTeam(id: string) {
    setVisibleToAll(false);
    setTeamIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  async function submit() {
    setSubmitting(true);
    try {
      const payload = { title, day, startTime, place, leadName, visibleToAll, teamIds };
      if (isEdit) {
        await api.patch(`/events/${eventId}`, payload);
      } else {
        await api.post('/events', payload);
      }
      await qc.invalidateQueries({ queryKey: ['events'] });
      const audience = visibleToAll ? 'Everyone' : allTeams.filter((t) => teamIds.includes(t.id)).map((t) => t.name).join(', ');
      navigate('/schedule', { state: { toast: `Saved. Visible to: ${audience || 'no one yet'}` } });
    } finally {
      setSubmitting(false);
    }
  }

  async function remove() {
    if (!eventId) return;
    setSubmitting(true);
    try {
      await api.delete(`/events/${eventId}`);
      await qc.invalidateQueries({ queryKey: ['events'] });
      navigate('/schedule');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-5 pt-5 pb-8">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="text-muted min-h-[44px]">
          Cancel
        </button>
        <h1 className="font-semibold">{isEdit ? 'Edit event' : 'Add to master schedule'}</h1>
        <div className="w-[44px]" />
      </div>

      <label htmlFor="event-title" className="text-sm font-medium mb-2 block">Event</label>
      <input
        id="event-title"
        className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-5"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Shuttle pickup"
      />

      <div className="flex gap-3 mb-5">
        <div className="flex-1">
          <label htmlFor="event-day" className="text-sm font-medium mb-2 block">Day</label>
          <input
            id="event-day"
            type="date"
            className="w-full h-[52px] rounded-card border border-line-strong px-4"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </div>
        <div className="flex-1">
          <label htmlFor="event-time" className="text-sm font-medium mb-2 block">Time</label>
          <input
            id="event-time"
            className="w-full h-[52px] rounded-card border border-line-strong px-4"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            placeholder="3:30 PM"
          />
        </div>
      </div>

      <label htmlFor="event-place" className="text-sm font-medium mb-2 block">Place</label>
      <input
        id="event-place"
        className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-5"
        value={place}
        onChange={(e) => setPlace(e.target.value)}
        placeholder="North lot"
      />

      <label htmlFor="event-lead" className="text-sm font-medium mb-2 block">Person in charge</label>
      <input
        id="event-lead"
        className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-6"
        value={leadName}
        onChange={(e) => setLeadName(e.target.value)}
        placeholder="Priya"
      />

      <p className="text-sm font-medium mb-3">Show on the schedule of</p>
      <div className="flex flex-wrap gap-2 mb-2">
        <Chip selected={visibleToAll} onClick={toggleEveryone}>
          Everyone
        </Chip>
        {allTeams.map((t) => (
          <Chip key={t.id} selected={teamIds.includes(t.id)} onClick={() => toggleTeam(t.id)}>
            {t.name}
          </Chip>
        ))}
      </div>
      <p className="text-sm text-muted mb-6">The couple and planner always see every event.</p>

      <PrimaryButton onClick={submit} disabled={!canSave || submitting}>
        {submitting ? 'Saving…' : isEdit ? 'Save event' : 'Add event'}
      </PrimaryButton>
      {isEdit && (
        <button onClick={remove} className="w-full text-center text-sm text-red-700 mt-4 min-h-[44px]">
          Delete event
        </button>
      )}
    </div>
  );
}
