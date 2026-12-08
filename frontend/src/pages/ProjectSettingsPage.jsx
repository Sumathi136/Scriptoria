import { Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ConfirmationDialog from '../components/ConfirmationDialog';
import EmptyState from '../components/EmptyState';
import FormInput from '../components/FormInput';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';

export default function ProjectSettingsPage() {
  const { projectId } = useParams();
  const { getProject, updateProject, deleteProject } = useProjects();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const project = getProject(projectId);

  const [form, setForm] = useState({
    title: project?.title || '',
    genre: project?.genre || '',
    language: project?.language || '',
    duration: project?.duration || 120,
    targetAudience: project?.targetAudience || '',
    tone: project?.tone || '',
    status: project?.status || 'In Development',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    await updateProject(project.id, { ...form, duration: Number(form.duration) });
    addToast('Project settings updated.', 'success');
  };

  const handleDelete = async () => {
    await deleteProject(project.id);
    addToast(`Deleted project "${project.title}".`, 'info');
    navigate('/dashboard');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
          Project Configuration
        </p>
        <h1 className="text-2xl font-bold text-slate-100 mt-1">{project.title} — Settings</h1>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 space-y-4"
      >
        <FormInput
          label="Project Title"
          name="title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Genre"
            name="genre"
            value={form.genre}
            onChange={(e) => setForm({ ...form, genre: e.target.value })}
          />
          <FormInput
            label="Language"
            name="language"
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Duration (minutes)"
            name="duration"
            type="number"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
          />
          <FormInput
            label="Project Status"
            name="status"
            type="select"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={['Concept', 'In Development', 'Story Approved', 'Screenplay Draft', 'Pre-Production Ready']}
          />
        </div>
        <FormInput
          label="Target Audience"
          name="targetAudience"
          value={form.targetAudience}
          onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
        />
        <FormInput
          label="Tone"
          name="tone"
          value={form.tone}
          onChange={(e) => setForm({ ...form, tone: e.target.value })}
        />

        <div className="pt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-sm cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Delete Project
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </form>

      <ConfirmationDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Permanently delete "${project.title}" and all its pre-production documents?`}
        confirmLabel="Delete Forever"
      />
    </div>
  );
}
