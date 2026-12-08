import { CalendarDays, Info, Plus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ShootingSchedulePage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const schedule = project.shootingSchedule || [];

  const handleGenerateSchedule = async () => {
    setError('');
    setGenerating(true);
    try {
      await api.post('/generate/schedule', { projectId: project.id });
      await fetchProjectById(project.id);
      addToast('AI shooting schedule proposal generated!', 'success');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate schedule.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddDay = async () => {
    const nextDay = schedule.length + 1;
    const updated = [
      ...schedule,
      {
        shootingDay: nextDay,
        scenes: ['TBD'],
        location: 'Location TBD',
        castRequired: [],
        estimatedDuration: '8 hrs',
        notes: 'Manual shoot day entry.',
      },
    ];
    try {
      await api.put(`/projects/${project.id}/schedule`, { shootingSchedule: updated });
      await fetchProjectById(project.id);
      addToast(`Added Day ${nextDay} to schedule.`, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to add shoot day.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Module 9 • Shooting Schedule
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — Shooting Schedule
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleAddDay}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-700 text-sm text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Shoot Day
          </button>
          <button
            onClick={handleGenerateSchedule}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 text-sm font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Generate AI Proposal
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p>
          <strong>Proposal Notice:</strong> Generated shooting schedules are AI-assisted proposals
          grouped by location and day/night requirements. Finalize call sheets with your AD and
          production team.
        </p>
      </div>

      <ErrorMessage message={error} />

      {generating ? (
        <LoadingSpinner label="Grouping scenes by location and day/night..." />
      ) : schedule.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No Shooting Schedule Yet"
          description="Generate a location-grouped shooting schedule proposal from your scene breakdown."
          actionLabel="Generate Schedule Proposal"
          onAction={handleGenerateSchedule}
        />
      ) : (
        <div className="space-y-4">
          {schedule.map((item) => (
            <div
              key={item.id || item.shootingDay}
              className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-bold">
                    DAY {item.shootingDay || item.day}
                  </span>
                  <h3 className="text-sm font-bold text-slate-100">{item.location}</h3>
                </div>
                <p className="text-xs text-slate-400">
                  Scenes: <span className="text-zinc-200">{(item.scenes || []).join(', ')}</span> •
                  Cast:{' '}
                  <span className="text-zinc-200">
                    {(item.castRequired || item.cast || []).join(', ') || 'TBD'}
                  </span>
                </p>
                <p className="text-xs text-zinc-500">{item.notes}</p>
              </div>
              <div className="shrink-0 text-right">
                <span className="px-3 py-1 rounded-full bg-zinc-800 text-xs font-medium text-zinc-200">
                  Est. {item.estimatedDuration || item.duration}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
