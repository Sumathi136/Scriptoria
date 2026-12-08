import {
  BookOpen,
  Bot,
  CalendarDays,
  ClipboardList,
  DollarSign,
  FileDown,
  FileText,
  Layers,
  Settings,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);
  const [exportOpen, setExportOpen] = useState(false);
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  if (!project) {
    return (
      <EmptyState
        title="Project Not Found"
        description="The requested film project does not exist or was deleted."
        actionLabel="Back to Dashboard"
        onAction={() => (window.location.href = '/dashboard')}
      />
    );
  }

  const modules = [
    {
      title: 'AI Story Development',
      status: project.story ? (project.story.approved ? 'Approved' : 'Draft Ready') : 'Not Started',
      icon: BookOpen,
      to: `/projects/${project.id}/story`,
      desc: 'Logline, synopses, 9-beat structure & outline.',
    },
    {
      title: 'Character Profiles',
      status: `${project.characters?.length || 0} Characters`,
      icon: Users,
      to: `/projects/${project.id}/characters`,
      desc: 'Identity, psychology, arcs & relationships.',
    },
    {
      title: 'Screenplay Editor',
      status: `${project.screenplay?.scenes?.length || 0} Scenes`,
      icon: FileText,
      to: `/projects/${project.id}/screenplay`,
      desc: 'Formatted screenplay scenes & dialogue.',
    },
    {
      title: 'Scene Breakdown',
      status: `${project.screenplay?.scenes?.length || 0} Extracted`,
      icon: Layers,
      to: `/projects/${project.id}/scenes`,
      desc: 'Locations, props, costumes & durations.',
    },
    {
      title: 'AI Story Assistant',
      status: 'Project RAG',
      icon: Bot,
      to: `/projects/${project.id}/assistant`,
      desc: 'Ask questions grounded in this project.',
    },
    {
      title: 'Production Planner',
      status: project.productionPlan ? 'Drafted' : 'Pending',
      icon: ClipboardList,
      to: `/projects/${project.id}/production`,
      desc: 'Cast, locations, props & equipment.',
    },
    {
      title: 'Shooting Schedule',
      status: `${project.shootingSchedule?.length || 0} Shoot Days`,
      icon: CalendarDays,
      to: `/projects/${project.id}/schedule`,
      desc: 'Location-grouped shooting proposal.',
    },
    {
      title: 'Budget Planner',
      status: `${project.budget?.items?.length || 0} Line Items`,
      icon: DollarSign,
      to: `/projects/${project.id}/budget`,
      desc: 'Category estimates & currency assumptions.',
    },
  ];

  const handleExportPdf = async (docType, label) => {
    setDownloading(docType);
    try {
      const res = await api.get(`/projects/${project.id}/export/${docType}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${project.title.replace(/\s+/g, '_')}_${docType}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      addToast(`Downloaded ${label} PDF.`, 'success');
    } catch (err) {
      addToast(err.response?.data?.error || `Failed to export ${label} PDF.`, 'error');
    } finally {
      setDownloading('');
    }
  };

  const handleExportClick = () => {
    setExportOpen(true);
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 font-medium">
              {project.genre}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-zinc-800 text-slate-300">
              {project.language} • {project.duration} min
            </span>
            <span className="px-2.5 py-1 rounded-full bg-zinc-800 text-slate-300">
              {project.tone}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
            {project.title}
          </h1>
          <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">
            {project.story?.logline || project.storyIdea}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={handleExportClick}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 hover:border-violet-400/45 text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-amber-400" />
            Export PDFs
          </button>
          <Link
            to={`/projects/${project.id}/settings`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.title}
              to={mod.to}
              className="group rounded-2xl border border-violet-500/20 bg-zinc-900/50 p-5 hover:border-violet-400/45 hover:bg-zinc-900 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-amber-400" />
                </div>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-zinc-800 text-slate-300">
                  {mod.status}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100 group-hover:text-amber-300 transition-colors">
                {mod.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{mod.desc}</p>
            </Link>
          );
        })}
      </div>

      <Modal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={`Export Pre-Production PDFs — ${project.title}`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { id: 'story', label: 'Story Document' },
            { id: 'characters', label: 'Character Profiles' },
            { id: 'screenplay', label: 'Screenplay (Formatted)' },
            { id: 'scenes', label: 'Scene Breakdown' },
            { id: 'production', label: 'Production Plan' },
            { id: 'schedule', label: 'Shooting Schedule' },
            { id: 'budget', label: 'Budget Report' },
          ].map((doc) => (
            <button
              key={doc.id}
              onClick={() => handleExportPdf(doc.id, doc.label)}
              disabled={Boolean(downloading)}
              className="flex items-center justify-between px-4 py-3 rounded-xl border border-violet-500/20 bg-zinc-950 hover:border-violet-400/45 text-sm text-zinc-200 cursor-pointer"
            >
              <span>{doc.label}</span>
              <FileDown className="w-4 h-4 text-amber-400" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
