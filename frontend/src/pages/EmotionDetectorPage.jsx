import {
  Activity,
  Clapperboard,
  HeartPulse,
  MessageSquareQuote,
  Sparkles,
  Theater,
  UserCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { getDefaultOutputLanguage, getOutputLanguageOptions } from '../utils/languages';

function getEmotionBadgeClass(emotion = '') {
  const lower = emotion.toLowerCase();
  if (lower.includes('fear') || lower.includes('horror') || lower.includes('dread') || lower.includes('terror')) {
    return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
  if (lower.includes('suspense') || lower.includes('tension') || lower.includes('mystery') || lower.includes('anxi')) {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
  if (lower.includes('sad') || lower.includes('grief') || lower.includes('sorrow') || lower.includes('melanchol')) {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  }
  if (lower.includes('anger') || lower.includes('rage') || lower.includes('fury') || lower.includes('conflict')) {
    return 'bg-red-500/15 text-red-300 border-red-500/30';
  }
  if (lower.includes('joy') || lower.includes('hope') || lower.includes('love') || lower.includes('relief')) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
  return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
}

export default function EmotionDetectorPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState(getDefaultOutputLanguage(project?.language));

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

  useEffect(() => {
    const cached = project?.story?.metadata?.emotionAnalysis;
    if (cached && !analysis) {
      setAnalysis(cached);
    }
  }, [project, analysis]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project from the dashboard." />;
  }

  const handleAnalyze = async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/generate/emotions', { projectId: project.id, language });
      setAnalysis(data.emotionAnalysis);
      await fetchProjectById(project.id);
      addToast('Scene & dialogue emotions analyzed successfully.', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to analyze emotions.');
    } finally {
      setLoading(false);
    }
  };

  const sceneEmotions = analysis?.sceneEmotions || [];
  const characterArcs = analysis?.characterArcs || [];
  const emotionalArc = analysis?.emotionalArc || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Emotion Detector • Directing &amp; Acting Guide
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — Scene &amp; Dialogue Emotions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Identify emotional beats, theme alignment, dialogue delivery cues, and character acting directions for movie planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Emotion Analysis Output Language"
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-amber-500"
          >
            {getOutputLanguageOptions(project.language).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <HeartPulse className="w-4 h-4" />
            {analysis ? 'Re-Analyze Emotions' : 'Detect Emotions & Acting Cues'}
          </button>
        </div>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading && <LoadingSpinner label="Analyzing scenes, dialogues, and character emotions..." />}

      {!loading && !analysis && (
        <EmptyState
          title="No Emotion Analysis Yet"
          description="Click 'Detect Emotions & Acting Cues' to analyze your scenes and dialogues for emotional intensity, theme alignment, and actor directing notes."
          action={
            <button
              type="button"
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm hover:bg-amber-400 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Run Emotion Detector
            </button>
          }
        />
      )}

      {!loading && analysis && (
        <div className="space-y-6">
          {/* Overall Theme & Emotional Arc */}
          <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 space-y-4">
            <div className="flex items-center gap-2 text-amber-400">
              <Activity className="w-5 h-5" />
              <h2 className="text-lg font-bold text-slate-100">Overall Theme &amp; Emotional Arc</h2>
            </div>
            {analysis.overallThemeTone && (
              <p className="text-sm text-slate-300 leading-relaxed">{analysis.overallThemeTone}</p>
            )}
            {emotionalArc.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {emotionalArc.map((beat, idx) => (
                  <div key={`${beat}-${idx}`} className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200">
                      {beat}
                    </span>
                    {idx < emotionalArc.length - 1 && (
                      <span className="text-zinc-600 text-xs font-bold">→</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Character Acting Arcs */}
          {characterArcs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Theater className="w-5 h-5 text-amber-400" />
                <h2 className="text-lg font-bold text-slate-100">Character Acting Profiles</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {characterArcs.map((char, idx) => (
                  <div
                    key={`${char.characterName}-${idx}`}
                    className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-100">{char.characterName}</h3>
                      {char.coreEmotion && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${getEmotionBadgeClass(
                            char.coreEmotion
                          )}`}
                        >
                          {char.coreEmotion}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{char.actingStyle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Scene-by-Scene Emotions & Dialogue Acting Cues */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clapperboard className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-bold text-slate-100">
                Scene-by-Scene Emotion &amp; Dialogue Breakdown ({sceneEmotions.length})
              </h2>
            </div>

            {sceneEmotions.map((scene, idx) => (
              <div
                key={`${scene.sceneNumber}-${idx}`}
                className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-bold">
                      SCENE {String(scene.sceneNumber).padStart(2, '0')}
                    </span>
                    <h3 className="font-screenplay text-sm font-bold text-slate-100">
                      {scene.heading}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-semibold ${getEmotionBadgeClass(
                        scene.dominantEmotion
                      )}`}
                    >
                      {scene.dominantEmotion}
                    </span>
                    {scene.secondaryEmotion && (
                      <span className="px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-slate-300">
                        Subtext: {scene.secondaryEmotion}
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-full bg-zinc-950 border border-violet-500/20 text-xs font-semibold text-amber-400">
                      Intensity {scene.intensity}/10
                    </span>
                  </div>
                </div>

                {/* Intensity Bar */}
                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all"
                    style={{ width: `${Math.min(100, Math.max(10, scene.intensity * 10))}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {scene.themeConnection && (
                    <div className="rounded-xl bg-[#070514]/80 border border-violet-500/15 p-3.5">
                      <span className="text-zinc-500 font-semibold uppercase tracking-wider block mb-1">
                        Theme Alignment
                      </span>
                      <p className="text-slate-300 leading-relaxed">{scene.themeConnection}</p>
                    </div>
                  )}
                  {scene.directingNote && (
                    <div className="rounded-xl bg-[#070514]/80 border border-violet-500/15 p-3.5">
                      <span className="text-zinc-500 font-semibold uppercase tracking-wider block mb-1">
                        Directing &amp; Mood Note
                      </span>
                      <p className="text-slate-300 leading-relaxed">{scene.directingNote}</p>
                    </div>
                  )}
                </div>

                {/* Character Performances in Scene */}
                {scene.characterPerformances?.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Character Acting &amp; Dialogue Cues
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {scene.characterPerformances.map((perf, pIdx) => (
                        <div
                          key={`${perf.characterName}-${pIdx}`}
                          className="rounded-xl border border-violet-500/20 bg-[#070514]/85 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                              {perf.characterName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${getEmotionBadgeClass(
                                perf.emotion
                              )}`}
                            >
                              {perf.emotion}
                            </span>
                          </div>
                          {perf.dialogueCue && (
                            <p className="text-xs text-slate-300 flex items-start gap-1.5">
                              <MessageSquareQuote className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-slate-400 font-medium">Dialogue:</strong>{' '}
                                {perf.dialogueCue}
                              </span>
                            </p>
                          )}
                          {perf.actingDirection && (
                            <p className="text-xs text-slate-300 flex items-start gap-1.5">
                              <Theater className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-slate-400 font-medium">Acting:</strong>{' '}
                                {perf.actingDirection}
                              </span>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
