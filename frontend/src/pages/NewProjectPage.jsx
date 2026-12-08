import { ArrowLeft, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import FormInput from '../components/FormInput';
import { PROJECT_LANGUAGES } from '../utils/languages';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';

const GENRES = [
  'Science Fiction Thriller',
  'Suspense Thriller',
  'Drama',
  'Mystery',
  'Action',
  'Horror',
  'Comedy',
  'Romance',
  'Documentary',
];

export default function NewProjectPage() {
  const [form, setForm] = useState({
    title: '',
    filmType: 'Feature Film',
    genre: 'Science Fiction Thriller',
    language: 'English',
    duration: '120',
    targetAudience: 'Young Adults & Adults',
    tone: 'Dark and Mysterious',
    storyIdea: '',
    additionalInstructions: '',
  });
  const [error, setError] = useState('');

  const { createProject } = useProjects();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Project title is required.');
      return;
    }
    if (!form.storyIdea.trim() || form.storyIdea.trim().length < 15) {
      setError('Please enter a story idea (at least 15 characters).');
      return;
    }

    try {
      const project = await createProject(form);
      addToast(`Project "${project.title}" created!`, 'success');
      navigate(`/projects/${project.id}/story`);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to create project. Please sign in first.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/dashboard"
          className="p-2 rounded-xl border border-violet-500/20 text-slate-400 hover:text-slate-100 hover:bg-zinc-900"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Create New Film Project</h1>
          <p className="text-sm text-slate-400">
            Define your core concept to initialize the pre-production pipeline.
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <FormInput
            label="Project Title"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g., THE LAST SIGNAL"
            required
          />
          <FormInput
            label="Film Type / Format"
            name="filmType"
            type="select"
            value={form.filmType}
            onChange={handleChange}
            options={[
              'Feature Film',
              'Short Film',
              'Drama Movie',
              'Web Series / Pilot',
              'Documentary',
              'Animation',
            ]}
            required
          />
          <FormInput
            label="Film Genre"
            name="genre"
            type="select"
            value={form.genre}
            onChange={handleChange}
            options={GENRES}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <FormInput
            label="Language"
            name="language"
            type="select"
            value={form.language}
            onChange={handleChange}
            options={PROJECT_LANGUAGES}
            required
          />
          <FormInput
            label="Intended Duration (min)"
            name="duration"
            type="number"
            min="5"
            max="300"
            value={form.duration}
            onChange={handleChange}
            required
          />
          <FormInput
            label="Target Audience"
            name="targetAudience"
            value={form.targetAudience}
            onChange={handleChange}
            placeholder="Young Adults & Adults"
          />
        </div>

        <FormInput
          label="Tone & Atmosphere"
          name="tone"
          value={form.tone}
          onChange={handleChange}
          placeholder="e.g., Dark, atmospheric, suspenseful"
        />

        <FormInput
          label="Story Idea / Concept"
          name="storyIdea"
          type="textarea"
          rows={4}
          value={form.storyIdea}
          onChange={handleChange}
          enableSpeak
          placeholder="In a future where communication networks have collapsed, a young radio engineer receives a mysterious signal from a person claiming to be transmitting from ten years in the future."
          required
        />

        <FormInput
          label="Additional Instructions (Optional)"
          name="additionalInstructions"
          type="textarea"
          rows={2}
          value={form.additionalInstructions}
          onChange={handleChange}
          placeholder="Any specific visual style, setting constraints, or character notes..."
        />

        <div className="pt-2 flex items-center justify-end gap-3">
          <Link
            to="/dashboard"
            className="px-5 py-2.5 rounded-xl border border-violet-500/20 text-sm font-medium text-slate-300 hover:bg-zinc-900"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Create Project & Continue
          </button>
        </div>
      </form>
    </div>
  );
}
