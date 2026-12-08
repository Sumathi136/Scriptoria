import { Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { getDefaultOutputLanguage, getOutputLanguageOptions } from '../utils/languages';

const DIALOGUE_MODES = [
  { id: 'more_suspenseful', label: 'More Suspenseful' },
  { id: 'more_emotional', label: 'More Emotional' },
  { id: 'naturalize_dialogue', label: 'Naturalize Dialogue' },
  { id: 'shorten', label: 'Shorten Scene' },
  { id: 'expand', label: 'Expand Scene' },
];

export default function ScreenplayEditorPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);

  const scenes = project?.screenplay?.scenes || [];
  const [selectedSceneId, setSelectedSceneId] = useState(null);
  const [draftHeading, setDraftHeading] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [refining, setRefining] = useState(false);
  const [language, setLanguage] = useState(getDefaultOutputLanguage(project?.language));

  useEffect(() => {
    if (project?.language) {
      setLanguage(getDefaultOutputLanguage(project.language));
    }
  }, [project?.language]);

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  const activeScene = scenes.find((s) => s.id === selectedSceneId) || scenes[0] || null;

  useEffect(() => {
    if (activeScene) {
      setDraftHeading(activeScene.heading || '');
      setDraftContent(activeScene.content || '');
    }
  }, [activeScene?.id, activeScene?.heading, activeScene?.content]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const handleSaveScene = async () => {
    if (!activeScene) return;
    setSaving(true);
    try {
      await api.put(`/scenes/${activeScene.id}`, {
        heading: draftHeading,
        content: draftContent,
        needsReview: true,
      });
      await fetchProjectById(project.id);
      addToast('Scene saved to database.', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to save scene.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddScene = async () => {
    try {
      const res = await api.post(`/projects/${project.id}/scenes`, {
        heading: 'INT. NEW LOCATION - DAY',
        location: 'New Location',
        timeOfDay: 'DAY',
        description: 'New scene description.',
        content: 'INT. NEW LOCATION - DAY\n\nAction description here.\n\n                    CHARACTER\n          Dialogue line here.\n',
      });
      await fetchProjectById(project.id);
      setSelectedSceneId(res.data.scene.id);
      addToast(`Added Scene ${res.data.scene.sceneNumber}.`, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to add scene.', 'error');
    }
  };

  const handleDeleteScene = async (id) => {
    try {
      await api.delete(`/scenes/${id}`);
      await fetchProjectById(project.id);
      if (selectedSceneId === id) setSelectedSceneId(null);
      addToast('Scene deleted.', 'info');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to delete scene.', 'error');
    }
  };

  const handleDialogueAction = async (mode) => {
    if (!activeScene) return;
    setRefining(true);
    try {
      await api.post('/generate/dialogue', {
        sceneId: activeScene.id,
        mode,
        language,
      });
      await fetchProjectById(project.id);
      addToast('Scene refined via Groq AI!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Dialogue refinement failed.', 'error');
    } finally {
      setRefining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Modules 4 & 6 • Screenplay & Dialogue Editor
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — {project.screenplay?.version || 'v1.0'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleAddScene}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-sm text-zinc-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Scene
          </button>
          <Link
            to={`/projects/${project.id}/screenplay/generate`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold"
          >
            <Sparkles className="w-4 h-4" /> Generate Batch
          </Link>
        </div>
      </div>

      {scenes.length === 0 ? (
        <EmptyState
          title="No Screenplay Scenes Yet"
          description="Generate your first screenplay batch or add a scene manually."
          actionLabel="Add First Scene"
          onAction={handleAddScene}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5">
            {scenes.map((scene) => (
              <div
                key={scene.id}
                onClick={() => setSelectedSceneId(scene.id)}
                className={`rounded-xl border p-3.5 cursor-pointer transition-colors ${
                  activeScene?.id === scene.id
                    ? 'border-amber-500/50 bg-amber-500/10'
                    : 'border-violet-500/20 bg-[#0e0b22]/85 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-400">SCENE {scene.sceneNumber}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteScene(scene.id);
                    }}
                    className="p-1 text-zinc-500 hover:text-rose-400"
                    title="Delete scene"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="font-screenplay text-xs font-bold text-slate-100 mt-1 truncate">
                  {scene.heading}
                </p>
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">{scene.description}</p>
              </div>
            ))}
          </div>

          {activeScene && (
            <div className="lg:col-span-8 rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-violet-500/20">
                <input
                  type="text"
                  value={draftHeading}
                  onChange={(e) => setDraftHeading(e.target.value)}
                  className="font-screenplay text-sm font-bold bg-zinc-950 border border-violet-500/20 rounded-lg px-3 py-2 text-amber-300 flex-1 min-w-[220px]"
                />
                <button
                  onClick={handleSaveScene}
                  disabled={saving || refining}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Scene'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {DIALOGUE_MODES.map((action) => (
                    <button
                      key={action.id}
                      onClick={() => handleDialogueAction(action.id)}
                      disabled={refining}
                      className="px-3 py-1.5 rounded-lg border border-zinc-700 hover:border-violet-400/45 text-xs text-slate-300 cursor-pointer"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Dialogue Output Language"
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500"
                >
                  {getOutputLanguageOptions(project.language).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {refining ? (
                <LoadingSpinner label="Refining scene dialogue via Groq..." />
              ) : (
                <textarea
                  rows={18}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  className="w-full font-screenplay text-sm leading-relaxed bg-zinc-950 border border-violet-500/20 rounded-xl p-5 text-slate-100 focus:outline-none focus:border-amber-500"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
