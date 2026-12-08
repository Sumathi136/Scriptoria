import { Calendar, Clock, Film, ArrowRight, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ProjectCard({ project, onDelete }) {
  const sceneCount = project.screenplay?.scenes?.length || 0;
  const charCount = project.characters?.length || 0;
  const updatedDate = new Date(project.updatedAt).toLocaleDateString();

  return (
    <div className="group rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 hover:border-amber-500/40 transition-all duration-300 flex flex-col justify-between shadow-lg">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Film className="w-3.5 h-3.5" />
            {project.genre}
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300">
            {project.status || 'Draft'}
          </span>
        </div>

        <Link to={`/projects/${project.id}`} className="block mt-4">
          <h3 className="text-lg font-bold text-zinc-100 group-hover:text-amber-400 transition-colors tracking-wide">
            {project.title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-zinc-400 line-clamp-2 leading-relaxed">
          {project.story?.logline || project.storyIdea}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 pt-4 border-t border-zinc-800/80 text-center">
          <div className="rounded-lg bg-zinc-950/70 py-2 px-1">
            <p className="text-xs text-zinc-500">Story</p>
            <p className="text-xs font-semibold text-zinc-200 mt-0.5">
              {project.story ? 'Ready' : 'Pending'}
            </p>
          </div>
          <div className="rounded-lg bg-zinc-950/70 py-2 px-1">
            <p className="text-xs text-zinc-500">Characters</p>
            <p className="text-xs font-semibold text-zinc-200 mt-0.5">{charCount}</p>
          </div>
          <div className="rounded-lg bg-zinc-950/70 py-2 px-1">
            <p className="text-xs text-zinc-500">Scenes</p>
            <p className="text-xs font-semibold text-zinc-200 mt-0.5">{sceneCount}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> {project.duration}m
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> {updatedDate}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onDelete && (
            <button
              onClick={() => onDelete(project)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              aria-label={`Delete ${project.title}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex items-center gap-1 font-semibold text-amber-400 hover:text-amber-300"
          >
            Open <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
