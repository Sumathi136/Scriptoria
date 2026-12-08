import {
  BookOpen,
  Bot,
  CalendarDays,
  Clapperboard,
  ClipboardList,
  DollarSign,
  FileText,
  Film,
  FolderPlus,
  HeartPulse,
  LayoutDashboard,
  Layers,
  LogOut,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';

export default function Sidebar({ isOpen, onClose }) {
  const { projectId } = useParams();
  const { projects, getProject } = useProjects();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const activeProject = projectId ? getProject(projectId) : null;

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-gradient-to-r from-violet-600/35 to-indigo-600/20 text-white border border-violet-400/40 shadow-sm shadow-violet-950/40'
        : 'text-slate-400 hover:text-slate-100 hover:bg-violet-500/10'
    }`;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#0b071f]/80 backdrop-blur-md border-r border-violet-500/20 flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-violet-500/15 flex items-center justify-between">
          <NavLink to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center shadow-sm shadow-violet-900/40">
              <Clapperboard className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-display font-bold tracking-wider text-white block leading-none">
                SCRIPTORIA
              </span>
              <span className="text-[10px] text-violet-300/70">Dream • Plan • Create</span>
            </div>
          </NavLink>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Workspace
            </p>
            <NavLink to="/dashboard" className={linkClass} onClick={onClose}>
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </NavLink>
            <NavLink to="/projects/new" className={linkClass} onClick={onClose}>
              <FolderPlus className="w-4 h-4" />
              New Film Project
            </NavLink>
          </div>

          {projects.length > 0 && (
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Your Projects ({projects.length})
              </p>
              {projects.map((proj) => (
                <NavLink
                  key={proj.id}
                  to={`/projects/${proj.id}`}
                  className={linkClass}
                  onClick={onClose}
                >
                  <Film className="w-4 h-4 shrink-0" />
                  <span className="truncate">{proj.title}</span>
                </NavLink>
              ))}
            </div>
          )}

          {activeProject && (
            <>
              <div className="px-3 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800">
                <p className="text-[11px] uppercase tracking-wider text-amber-500 font-semibold">
                  Active Project
                </p>
                <p className="text-sm font-bold text-zinc-100 truncate mt-0.5">
                  {activeProject.title}
                </p>
                <p className="text-xs text-zinc-500 truncate">{activeProject.genre}</p>
              </div>

              <div className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Creative Pipeline
                </p>
                <NavLink to={`/projects/${projectId}`} end className={linkClass} onClick={onClose}>
                  <Film className="w-4 h-4" />
                  Project Overview
                </NavLink>
                <NavLink to={`/projects/${projectId}/story`} className={linkClass} onClick={onClose}>
                  <BookOpen className="w-4 h-4" />
                  Story Generator
                </NavLink>
                <NavLink to={`/projects/${projectId}/characters`} className={linkClass} onClick={onClose}>
                  <Users className="w-4 h-4" />
                  Characters
                </NavLink>
                <NavLink to={`/projects/${projectId}/screenplay`} className={linkClass} onClick={onClose}>
                  <FileText className="w-4 h-4" />
                  Screenplay Editor
                </NavLink>
                <NavLink to={`/projects/${projectId}/scenes`} className={linkClass} onClick={onClose}>
                  <Layers className="w-4 h-4" />
                  Scene Breakdown
                </NavLink>
                <NavLink to={`/projects/${projectId}/emotions`} className={linkClass} onClick={onClose}>
                  <HeartPulse className="w-4 h-4" />
                  Emotion Detector
                </NavLink>
                <NavLink to={`/projects/${projectId}/assistant`} className={linkClass} onClick={onClose}>
                  <Bot className="w-4 h-4" />
                  AI Story Assistant
                </NavLink>
              </div>

              <div className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Pre-Production
                </p>
                <NavLink to={`/projects/${projectId}/production`} className={linkClass} onClick={onClose}>
                  <ClipboardList className="w-4 h-4" />
                  Production Planner
                </NavLink>
                <NavLink to={`/projects/${projectId}/schedule`} className={linkClass} onClick={onClose}>
                  <CalendarDays className="w-4 h-4" />
                  Shooting Schedule
                </NavLink>
                <NavLink to={`/projects/${projectId}/budget`} className={linkClass} onClick={onClose}>
                  <DollarSign className="w-4 h-4" />
                  Budget Planner
                </NavLink>
                <NavLink to={`/projects/${projectId}/settings`} className={linkClass} onClick={onClose}>
                  <Settings className="w-4 h-4" />
                  Project Settings
                </NavLink>
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-zinc-800/90 flex items-center justify-between gap-2">
          <NavLink
            to="/profile"
            onClick={onClose}
            className="min-w-0 flex-1 rounded-lg px-2 py-1 -mx-2 hover:bg-zinc-900 transition-colors"
            title="User Account Settings"
          >
            <p className="text-sm font-medium text-zinc-200 truncate">{user?.name || 'Filmmaker'}</p>
            <p className="text-xs text-zinc-500 truncate">{user?.email || 'Local Studio'}</p>
          </NavLink>
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 transition-colors cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  );
}
