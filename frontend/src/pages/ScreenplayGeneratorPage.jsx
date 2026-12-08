import { FileText, Sparkles } from 'lucide-react';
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

export default function ScreenplayGeneratorPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const project = getProject(projectId);

  const [batchSize, setBatchSize] = useState('3');
  const [style, setStyle] = useState('Feature Film');
  const [language, setLanguage] = useState(getDefaultOutputLanguage(project?.language));
  const [instructions, setInstructions] = useState('');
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
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setGenerating(true);
    try {
      const res = await api.post('/generate/screenplay', {
        projectId: project.id,
        batchSize: Number(batchSize),
        format: style,
        language,
        instructions,
      });
      await fetchProjectById(project.id);
      addToast(`Generated ${res.data.generatedCount} screenplay scene(s)!`, 'success');
      navigate(`/projects/${project.id}/screenplay`);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Screenplay generation failed.';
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
            Module 4 • AI Screenplay Generator
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — Screenplay Batch Setup
          </h1>
        </div>
        <Link
          to={`/projects/${project.id}/screenplay`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-700 text-sm text-zinc-200 hover:bg-zinc-900"
        >
          <FileText className="w-4 h-4" /> Open Editor
        </Link>
      </div>

      <ErrorMessage message={error} />

      {generating ? (
        <LoadingSpinner label="Generating screenplay batch using approved story & character bible..." />
      ) : (
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Format"
              name="style"
              type="select"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              options={['Feature Film', 'Short Film', 'Pilot Episode']}
            />
            <FormInput
              label="Batch Size (To Avoid Token Limits)"
              name="batchSize"
              type="select"
              value={batchSize}
              onChange={(e) => setBatchSize(e.target.value)}
              options={[
                { value: '1', label: '1 Scene (Single Scene)' },
                { value: '3', label: '3 Scenes per Batch' },
                { value: '5', label: '5 Scenes per Batch' },
              ]}
            />
          </div>

          <FormInput
            label="Output Language"
            name="language"
            type="select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={getOutputLanguageOptions(project.language)}
          />

          <FormInput
            label="Director / Screenwriter Instructions"
            name="instructions"
            type="textarea"
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="e.g., Emphasize visual suspense, minimal exposition, and crisp subtext in dialogue..."
          />

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Generate Screenplay Batch
          </button>
        </form>
      )}
    </div>
  );
}
