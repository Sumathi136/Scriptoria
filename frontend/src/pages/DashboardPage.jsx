import { BookOpen, Clapperboard, FileText, Film, FolderPlus, Layers, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmationDialog from '../components/ConfirmationDialog';
import EmptyState from '../components/EmptyState';
import FeatureCard from '../components/FeatureCard';
import ProjectCard from '../components/ProjectCard';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const { projects, deleteProject } = useProjects();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [projectToDelete, setProjectToDelete] = useState(null);

  const totalCharacters = projects.reduce((acc, p) => acc + (p.characters?.length || 0), 0);
  const totalScenes = projects.reduce(
    (acc, p) => acc + (p.screenplay?.scenes?.length || 0),
    0
  );
  const storiesReady = projects.filter((p) => Boolean(p.story)).length;

  const firstProjectId = projects[0]?.id;

  const handleConfirmDelete = async () => {
    if (projectToDelete) {
      try {
        await deleteProject(projectToDelete.id);
        addToast(`Deleted project "${projectToDelete.title}".`, 'info');
      } catch (err) {
        addToast(err.response?.data?.error || 'Failed to delete project.', 'error');
      } finally {
        setProjectToDelete(null);
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950/20 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Studio Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 mt-1">
            Welcome back, {user?.name || 'Filmmaker'}
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-xl">
            Manage your film projects, develop stories, draft screenplays, and coordinate
            pre-production from one unified workspace.
          </p>
        </div>
        <Link
          to="/projects/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm shrink-0 transition-colors shadow-lg shadow-amber-500/15"
        >
          <FolderPlus className="w-4 h-4" />
          Create New Project
        </Link>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Film Projects</span>
            <Film className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100 mt-2">{projects.length}</p>
        </div>
        <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Stories Developed</span>
            <BookOpen className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100 mt-2">{storiesReady}</p>
        </div>
        <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Characters Created</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100 mt-2">{totalCharacters}</p>
        </div>
        <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Scenes</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100 mt-2">{totalScenes}</p>
        </div>
      </div>

      {/* Recent Projects */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-100">Your Film Projects</h2>
          <Link to="/projects/new" className="text-xs font-medium text-amber-400 hover:text-amber-300">
            + New Project
          </Link>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            icon={Clapperboard}
            title="No Film Projects Yet"
            description="Start by creating your first film project with a simple story idea."
            actionLabel="Create Film Project"
            onAction={() => navigate('/projects/new')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onDelete={(proj) => setProjectToDelete(proj)}
              />
            ))}
          </div>
        )}
      </section>

      {/* AI Feature Quick Actions */}
      <section>
        <h2 className="text-lg font-bold text-slate-100 mb-4">Quick Studio Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FeatureCard
            icon={BookOpen}
            title="AI Story Generator"
            badge="Step 1"
            description="Develop loglines, synopses, and 9-beat outlines from your movie idea."
            onClick={() =>
              navigate(firstProjectId ? `/projects/${firstProjectId}/story` : '/projects/new')
            }
          />
          <FeatureCard
            icon={Users}
            title="Character Bible"
            badge="Step 2"
            description="Build consistent protagonists, antagonists, and relationship maps."
            onClick={() =>
              navigate(firstProjectId ? `/projects/${firstProjectId}/characters` : '/projects/new')
            }
          />
          <FeatureCard
            icon={FileText}
            title="Screenplay Editor"
            badge="Step 3"
            description="Write and refine formatted screenplay scenes and dialogues."
            onClick={() =>
              navigate(firstProjectId ? `/projects/${firstProjectId}/screenplay` : '/projects/new')
            }
          />
        </div>
      </section>

      <ConfirmationDialog
        isOpen={Boolean(projectToDelete)}
        onClose={() => setProjectToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Film Project"
        message={`Are you sure you want to delete "${projectToDelete?.title}"? All associated story, character, and screenplay data will be removed.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}
