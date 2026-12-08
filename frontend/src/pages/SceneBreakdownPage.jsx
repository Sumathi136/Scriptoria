import { AlertCircle, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import { useProjects } from '../context/ProjectContext';

export default function SceneBreakdownPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const project = getProject(projectId);

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  const [search, setSearch] = useState('');
  const [intExtFilter, setIntExtFilter] = useState('ALL');
  const [timeFilter, setTimeFilter] = useState('ALL');

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const scenes = project.screenplay?.scenes || [];

  const filtered = scenes.filter((scene) => {
    const matchesSearch =
      !search ||
      scene.heading.toLowerCase().includes(search.toLowerCase()) ||
      scene.location.toLowerCase().includes(search.toLowerCase()) ||
      scene.characters?.some((c) => c.toLowerCase().includes(search.toLowerCase()));
    const matchesIntExt = intExtFilter === 'ALL' || scene.intExt === intExtFilter;
    const matchesTime = timeFilter === 'ALL' || scene.timeOfDay === timeFilter;
    return matchesSearch && matchesIntExt && matchesTime;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
          Module 5 • Scene Breakdown
        </p>
        <h1 className="text-2xl font-bold text-slate-100 mt-1">
          {project.title} — Scene Breakdown ({filtered.length})
        </h1>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by location, heading, or character..."
            className="w-full rounded-xl border border-violet-500/20 bg-zinc-950 pl-10 pr-4 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={intExtFilter}
          onChange={(e) => setIntExtFilter(e.target.value)}
          className="rounded-xl border border-violet-500/20 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-200"
        >
          <option value="ALL">All INT / EXT</option>
          <option value="INT.">INT. Only</option>
          <option value="EXT.">EXT. Only</option>
        </select>
        <select
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
          className="rounded-xl border border-violet-500/20 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-200"
        >
          <option value="ALL">All Times</option>
          <option value="DAY">DAY</option>
          <option value="NIGHT">NIGHT</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No Matching Scenes"
          description="Try clearing your filters or generate scenes in the Screenplay Editor."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((scene) => (
            <div
              key={scene.id}
              className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-bold">
                    SCENE {String(scene.sceneNumber).padStart(2, '0')}
                  </span>
                  <h3 className="font-screenplay text-sm font-bold text-slate-100">
                    {scene.heading}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {scene.needsReview && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                      <AlertCircle className="w-3.5 h-3.5" /> Needs Review
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 text-slate-300">
                    ~{scene.estimatedDuration} min
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-300">{scene.description}</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-violet-500/15 text-xs">
                <div>
                  <span className="text-zinc-500 block mb-1">Characters</span>
                  <span className="text-zinc-200">{scene.characters?.join(', ') || 'None'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block mb-1">Props & Costumes</span>
                  <span className="text-zinc-200">
                    {[...(scene.props || []), ...(scene.costumes || [])].join(', ') || 'Standard'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block mb-1">Special Requirements</span>
                  <span className="text-zinc-200">{scene.specialRequirements || 'None'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
