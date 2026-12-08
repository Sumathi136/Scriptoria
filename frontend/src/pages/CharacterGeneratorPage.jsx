import { Sparkles, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import FormInput from '../components/FormInput';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { getDefaultOutputLanguage, getOutputLanguageOptions } from '../utils/languages';

export default function CharacterGeneratorPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const project = getProject(projectId);

  const [roleCount, setRoleCount] = useState('4');
  const [language, setLanguage] = useState(getDefaultOutputLanguage(project?.language));
  const [focusNotes, setFocusNotes] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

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

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project first." />;
  }

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setGenerating(true);
    try {
      const res = await api.post('/generate/characters', {
        projectId: project.id,
        roleCount: Number(roleCount),
        language,
        focusNotes,
        replaceExisting,
      });
      await fetchProjectById(project.id);
      addToast(`Generated ${res.data.generatedCount} character profiles!`, 'success');
      navigate(`/projects/${project.id}/characters`);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Character generation failed.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Module 3 • AI Character Generator
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">{project.title} — Cast Builder</h1>
        </div>
        <Link
          to={`/projects/${project.id}/characters`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-700 text-sm text-zinc-200 hover:bg-zinc-900"
        >
          <Users className="w-4 h-4" /> View Character Bible
        </Link>
      </div>

      <ErrorMessage message={error} />

      {generating ? (
        <LoadingSpinner label="Analyzing story and building consistent character profiles via Groq..." />
      ) : (
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 sm:p-8 space-y-5"
        >
          <div className="rounded-xl border border-violet-500/20 bg-[#070514]/80 p-4 text-xs text-slate-400">
            <span className="text-amber-400 font-semibold">Story Context: </span>
            {project.story?.logline || project.storyIdea}
          </div>

          <FormInput
            label="Number of Characters to Generate"
            name="roleCount"
            type="select"
            value={roleCount}
            onChange={(e) => setRoleCount(e.target.value)}
            options={[
              { value: '3', label: '3 Core Characters (Protagonist, Antagonist, Key Ally)' },
              { value: '4', label: '4 Characters (+ Supporting)' },
              { value: '6', label: '6 Characters (Full Ensemble)' },
            ]}
          />

          <FormInput
            label="Output Language"
            name="language"
            type="select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={getOutputLanguageOptions(project.language)}
          />

          <FormInput
            label="Character Focus & Consistency Notes"
            name="focusNotes"
            type="textarea"
            rows={4}
            value={focusNotes}
            onChange={(e) => setFocusNotes(e.target.value)}
            placeholder="Specify age ranges, professions, relationships, or cultural context to preserve..."
          />

          <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-950 text-amber-500"
            />
            Replace existing characters in this project (otherwise append new ones)
          </label>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Generate Character Profiles
          </button>
        </form>
      )}
    </div>
  );
}
