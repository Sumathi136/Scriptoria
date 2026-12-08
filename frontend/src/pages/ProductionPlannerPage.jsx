import { CheckCircle2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ProductionPlannerPage() {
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

  const plan = project.productionPlan;

  const handleGenerate = async () => {
    setError('');
    setGenerating(true);
    try {
      await api.post('/generate/production', { projectId: project.id });
      await fetchProjectById(project.id);
      addToast('Production plan generated from screenplay scenes!', 'success');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate production plan.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async () => {
    try {
      await api.put(`/projects/${project.id}/production`, { approved: true });
      await fetchProjectById(project.id);
      addToast('Production plan approved.', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to approve plan.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Module 8 • AI Production Planning
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — Production Requirements
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 text-sm font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Generate Production Plan
          </button>
          {plan && (
            <button
              onClick={handleApprove}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {plan.approved ? 'Approved' : 'Approve Plan'}
            </button>
          )}
        </div>
      </div>

      <ErrorMessage message={error} />

      {generating ? (
        <LoadingSpinner label="Analyzing screenplay scenes for cast, location, props & equipment..." />
      ) : !plan ? (
        <EmptyState
          title="No Production Plan Yet"
          description="Generate cast, location, props, costume, and equipment requirements directly from your scene breakdown."
          actionLabel="Generate Production Plan"
          onAction={handleGenerate}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 space-y-3">
            <h2 className="text-base font-bold text-amber-400">Cast Requirements</h2>
            <div className="space-y-2">
              {plan.castRequirements?.map((c, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#070514]/80 border border-violet-500/20 p-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-100">{c.characterName}</p>
                    <p className="text-slate-400">{c.role}</p>
                  </div>
                  <div className="text-right text-slate-400">
                    <p>{c.sceneCount} scenes</p>
                    <p>Refs: {c.sceneRefs}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 space-y-3">
            <h2 className="text-base font-bold text-amber-400">Location Requirements</h2>
            <div className="space-y-2">
              {plan.locationRequirements?.map((loc, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#070514]/80 border border-violet-500/20 p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-100">{loc.name}</span>
                    <span className="text-amber-400">
                      {loc.intExt} • {loc.dayNight}
                    </span>
                  </div>
                  <p className="text-slate-400">
                    Scenes: {loc.scenes} — {loc.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 space-y-2">
            <h2 className="text-base font-bold text-amber-400">Props & Costumes</h2>
            <p className="text-xs text-slate-400 font-semibold mt-2">Props</p>
            <ul className="list-disc list-inside text-xs text-zinc-200 space-y-1">
              {plan.propsRequirements?.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            <p className="text-xs text-slate-400 font-semibold pt-2">Costumes</p>
            <ul className="list-disc list-inside text-xs text-zinc-200 space-y-1">
              {plan.costumeRequirements?.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 space-y-2">
            <h2 className="text-base font-bold text-amber-400">Equipment & Special Requirements</h2>
            <p className="text-xs text-slate-400 font-semibold mt-2">Equipment</p>
            <ul className="list-disc list-inside text-xs text-zinc-200 space-y-1">
              {plan.equipmentRequirements?.map((eq, i) => (
                <li key={i}>{eq}</li>
              ))}
            </ul>
            <p className="text-xs text-slate-400 font-semibold pt-2">Special / SFX / Stunts</p>
            <ul className="list-disc list-inside text-xs text-zinc-200 space-y-1">
              {plan.specialRequirements?.map((sp, i) => (
                <li key={i}>{sp}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
