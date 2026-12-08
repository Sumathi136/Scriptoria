import { Plus, RefreshCw, Sparkles, Trash2, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConfirmationDialog from '../components/ConfirmationDialog';
import EmptyState from '../components/EmptyState';
import FormInput from '../components/FormInput';
import Modal from '../components/Modal';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function CharacterManagementPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const project = getProject(projectId);

  const [selectedChar, setSelectedChar] = useState(null);
  const [charToDelete, setCharToDelete] = useState(null);
  const [regeneratingId, setRegeneratingId] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newChar, setNewChar] = useState({
    name: '',
    age: '',
    role: 'Supporting',
    category: 'Supporting',
    appearance: '',
    personality: '',
    motivation: '',
    relationships: '',
  });

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const characters = project.characters || [];

  const handleAddCharacter = async (e) => {
    e.preventDefault();
    if (!newChar.name.trim()) return;
    try {
      const res = await api.post(`/projects/${project.id}/characters`, newChar);
      await fetchProjectById(project.id);
      setNewChar({
        name: '',
        age: '',
        role: 'Supporting',
        category: 'Supporting',
        appearance: '',
        personality: '',
        motivation: '',
        relationships: '',
      });
      setIsAddOpen(false);
      addToast(`Added character "${res.data.character.name}".`, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to add character.', 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/characters/${selectedChar.id}`, selectedChar);
      await fetchProjectById(project.id);
      setSelectedChar(null);
      addToast('Character profile updated in database.', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to update character.', 'error');
    }
  };

  const handleRegenerateSingle = async (char) => {
    setRegeneratingId(char.id);
    try {
      await api.post(`/generate/characters/${char.id}/regenerate`, {});
      await fetchProjectById(project.id);
      addToast(`Regenerated profile for "${char.name}".`, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Regeneration failed.', 'error');
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleDelete = async () => {
    if (!charToDelete) return;
    try {
      await api.delete(`/characters/${charToDelete.id}`);
      await fetchProjectById(project.id);
      addToast(`Removed "${charToDelete.name}".`, 'info');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to delete character.', 'error');
    } finally {
      setCharToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Module 3 • Character Bible
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — Characters ({characters.length})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-sm text-zinc-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Character
          </button>
          <Link
            to={`/projects/${project.id}/characters/generate`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold"
          >
            <Sparkles className="w-4 h-4" /> AI Generate
          </Link>
        </div>
      </div>

      {characters.length === 0 ? (
        <EmptyState
          icon={User}
          title="No Characters Yet"
          description="Generate character profiles from your story or add one manually."
          actionLabel="Open Character Generator"
          onAction={() => navigate(`/projects/${project.id}/characters/generate`)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {characters.map((char) => (
            <div
              key={char.id}
              className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 flex flex-col justify-between hover:border-violet-400/45 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25 font-medium">
                    {char.category || char.role}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleRegenerateSingle(char)}
                      disabled={regeneratingId === char.id}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-amber-400 cursor-pointer"
                      title="Regenerate character with AI"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${regeneratingId === char.id ? 'animate-spin text-amber-400' : ''}`}
                      />
                    </button>
                    <button
                      onClick={() => setCharToDelete(char)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 cursor-pointer"
                      aria-label={`Delete ${char.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-100 mt-3">
                  {char.name}{' '}
                  {char.age ? <span className="text-sm font-normal text-slate-400">({char.age})</span> : null}
                </h3>
                <p className="text-xs text-slate-400 mt-1">{char.role}</p>

                <div className="mt-4 space-y-2 text-xs text-slate-300">
                  {char.personality && (
                    <p>
                      <span className="text-zinc-500">Personality:</span> {char.personality}
                    </p>
                  )}
                  {char.motivation && (
                    <p>
                      <span className="text-zinc-500">Motivation:</span> {char.motivation}
                    </p>
                  )}
                  {char.relationships && (
                    <p>
                      <span className="text-zinc-500">Relationships:</span> {char.relationships}
                    </p>
                  )}
                </div>
              </div>

              <button
                onClick={() => setSelectedChar({ ...char })}
                className="mt-5 w-full py-2 rounded-xl border border-zinc-700 hover:border-violet-400/45 text-xs font-semibold text-zinc-200 hover:text-amber-300 transition-colors cursor-pointer"
              >
                View & Edit Profile
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedChar)}
        onClose={() => setSelectedChar(null)}
        title={`Edit ${selectedChar?.name || 'Character'}`}
        maxWidth="max-w-2xl"
      >
        {selectedChar && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormInput
                label="Name"
                name="name"
                value={selectedChar.name}
                onChange={(e) => setSelectedChar({ ...selectedChar, name: e.target.value })}
                required
              />
              <FormInput
                label="Age"
                name="age"
                value={selectedChar.age}
                onChange={(e) => setSelectedChar({ ...selectedChar, age: e.target.value })}
              />
              <FormInput
                label="Category"
                name="category"
                type="select"
                value={selectedChar.category || 'Supporting'}
                onChange={(e) => setSelectedChar({ ...selectedChar, category: e.target.value })}
                options={['Protagonist', 'Antagonist', 'Supporting', 'Minor']}
              />
            </div>
            <FormInput
              label="Physical Appearance"
              name="appearance"
              type="textarea"
              rows={2}
              value={selectedChar.appearance || ''}
              onChange={(e) => setSelectedChar({ ...selectedChar, appearance: e.target.value })}
            />
            <FormInput
              label="Personality Traits"
              name="personality"
              type="textarea"
              rows={2}
              value={selectedChar.personality || ''}
              onChange={(e) => setSelectedChar({ ...selectedChar, personality: e.target.value })}
            />
            <FormInput
              label="Background"
              name="background"
              type="textarea"
              rows={2}
              value={selectedChar.background || ''}
              onChange={(e) => setSelectedChar({ ...selectedChar, background: e.target.value })}
            />
            <FormInput
              label="Main Motivation"
              name="motivation"
              type="textarea"
              rows={2}
              value={selectedChar.motivation || ''}
              onChange={(e) => setSelectedChar({ ...selectedChar, motivation: e.target.value })}
            />
            <FormInput
              label="Goals"
              name="goals"
              value={selectedChar.goals || ''}
              onChange={(e) => setSelectedChar({ ...selectedChar, goals: e.target.value })}
            />
            <FormInput
              label="Relationships"
              name="relationships"
              value={selectedChar.relationships || ''}
              onChange={(e) => setSelectedChar({ ...selectedChar, relationships: e.target.value })}
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedChar(null)}
                className="px-4 py-2 rounded-xl border border-zinc-700 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Character">
        <form onSubmit={handleAddCharacter} className="space-y-4">
          <FormInput
            label="Character Name"
            name="name"
            value={newChar.name}
            onChange={(e) => setNewChar({ ...newChar, name: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="Age"
              name="age"
              value={newChar.age}
              onChange={(e) => setNewChar({ ...newChar, age: e.target.value })}
            />
            <FormInput
              label="Category"
              name="category"
              type="select"
              value={newChar.category}
              onChange={(e) => setNewChar({ ...newChar, category: e.target.value })}
              options={['Protagonist', 'Antagonist', 'Supporting', 'Minor']}
            />
          </div>
          <FormInput
            label="Personality"
            name="personality"
            type="textarea"
            rows={2}
            value={newChar.personality}
            onChange={(e) => setNewChar({ ...newChar, personality: e.target.value })}
          />
          <FormInput
            label="Motivation"
            name="motivation"
            type="textarea"
            rows={2}
            value={newChar.motivation}
            onChange={(e) => setNewChar({ ...newChar, motivation: e.target.value })}
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            Create Character
          </button>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(charToDelete)}
        onClose={() => setCharToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Character"
        message={`Remove "${charToDelete?.name}" from this project?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
