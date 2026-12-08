import { CheckCircle2, RefreshCw, Sparkles, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import FormInput from '../components/FormInput';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { getDefaultOutputLanguage, getOutputLanguageOptions } from '../utils/languages';

const EMPTY_STORY = {
  approved: false,
  suggestedTitles: [],
  coreConcept: '',
  centralTheme: '',
  logline: '',
  shortSynopsis: '',
  detailedSynopsis: '',
  structure: {
    opening: '',
    protagonistIntro: '',
    incitingIncident: '',
    risingAction: '',
    majorConflict: '',
    midpoint: '',
    crisis: '',
    climax: '',
    resolution: '',
  },
  outline: [],
  mainConflict: '',
  secondaryConflicts: '',
  themes: '',
  emotionalTone: '',
  narrativeStyle: '',
  suggestedEnding: '',
};

export default function StoryGeneratorPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById, updateProject, saveStory } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [idea, setIdea] = useState('');
  const [language, setLanguage] = useState('English');
  const [customInstruction, setCustomInstruction] = useState('');
  const [storyDraft, setStoryDraft] = useState(EMPTY_STORY);

  // Audio Narrator state
  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechRate, setSpeechRate] = useState('1.0');
  const [listeningStory, setListeningStory] = useState(false);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoiceURI) {
        setSelectedVoiceURI(list[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, [selectedVoiceURI]);

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  useEffect(() => {
    if (project) {
      setIdea(project.storyIdea || '');
      setLanguage(getDefaultOutputLanguage(project.language));
    }
  }, [project?.id]);

  useEffect(() => {
    if (project?.story) {
      setStoryDraft({
        ...EMPTY_STORY,
        ...project.story,
        structure: { ...EMPTY_STORY.structure, ...(project.story.structure || {}) },
      });
    }
  }, [project?.id, project?.story?.updatedAt]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Please select a valid project." />;
  }

  const hasStoryContent = Boolean(
    storyDraft.logline || storyDraft.shortSynopsis || storyDraft.detailedSynopsis
  );

  const handleListenStory = () => {
    if (!('speechSynthesis' in window)) {
      addToast('Text-to-speech is not supported in this browser.', 'error');
      return;
    }
    if (listeningStory) {
      window.speechSynthesis.cancel();
      setListeningStory(false);
      return;
    }
    const s = storyDraft.structure || {};
    const fullText = [
      storyDraft.logline,
      storyDraft.detailedSynopsis || storyDraft.shortSynopsis,
      s.opening,
      s.protagonistIntro,
      s.incitingIncident,
      s.risingAction,
      s.majorConflict,
      s.midpoint,
      s.crisis,
      s.climax,
      s.resolution,
      storyDraft.suggestedEnding,
    ]
      .filter(Boolean)
      .join('. ');

    if (!fullText) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(fullText);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosen) u.voice = chosen;
    u.rate = Number(speechRate) || 1.0;
    u.onend = () => setListeningStory(false);
    u.onerror = () => setListeningStory(false);
    setListeningStory(true);
    window.speechSynthesis.speak(u);
  };

  const handleGenerate = async (action = 'generate') => {
    setError('');
    setGenerating(true);
    try {
      const res = await api.post('/generate/story', {
        projectId: project.id,
        storyIdea: idea,
        genre: project.genre,
        tone: project.tone,
        language,
        action,
        customInstruction,
      });
      const generatedStory = res.data.story;
      setStoryDraft({
        ...EMPTY_STORY,
        ...generatedStory,
        structure: { ...EMPTY_STORY.structure, ...(generatedStory.structure || {}) },
      });
      await fetchProjectById(project.id);
      addToast('AI story generated and saved to SQLite!', 'success');
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Story generation failed.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async () => {
    setSaving(true);
    try {
      const approved = { ...storyDraft, approved: true };
      setStoryDraft(approved);
      await saveStory(project.id, approved);
      await updateProject(project.id, { status: 'Story Approved' });
      addToast('Story approved! Ready for Character Development.', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve story.');
    } finally {
      setSaving(false);
    }
  };

  const s = storyDraft.structure || {};
  const beginningText = [s.opening, s.protagonistIntro, s.incitingIncident].filter(Boolean).join(' ');
  const middleText = [s.risingAction, s.majorConflict, s.midpoint].filter(Boolean).join(' ');
  const endingText = [s.crisis, s.climax, s.resolution, storyDraft.suggestedEnding]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Module 2 • AI Story Development
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">{project.title} — Story Studio</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleApprove}
            disabled={saving || generating || !hasStoryContent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {storyDraft.approved ? 'Story Approved' : 'Approve Story'}
          </button>
          <Link
            to={`/projects/${project.id}/characters`}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold"
          >
            Next: Characters →
          </Link>
        </div>
      </div>

      <ErrorMessage message={error} onRetry={() => handleGenerate('generate')} />

      {/* Prompt & Controls */}
      <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 space-y-4">
        <FormInput
          label="Movie Idea / Premise"
          name="storyIdea"
          type="textarea"
          rows={3}
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          enableSpeak
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Output Language"
            name="language"
            type="select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={getOutputLanguageOptions(project.language)}
          />
          <FormInput
            label="Optional Refinement Instruction"
            name="customInstruction"
            value={customInstruction}
            onChange={(e) => setCustomInstruction(e.target.value)}
            placeholder="e.g., Make the midpoint twist darker..."
          />
        </div>
        <div className="flex flex-wrap gap-2.5 items-center">
          <button
            onClick={() => handleGenerate('generate')}
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-amber-500 hover:from-violet-500 hover:to-amber-400 disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-violet-950/50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Generate Story
          </button>
          {[
            { id: 'regenerate', label: 'Regenerate' },
            { id: 'expand_synopsis', label: 'Expand Synopsis' },
            { id: 'modify_ending', label: 'Modify Ending' },
            { id: 'improve_plot', label: 'Improve Plot' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => handleGenerate(btn.id)}
              disabled={generating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-700 hover:border-violet-400/45 text-xs font-medium text-slate-300 hover:text-slate-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> {btn.label}
            </button>
          ))}
        </div>
      </div>

      {generating ? (
        <LoadingSpinner label="Generating structured story via Groq Cloud..." />
      ) : hasStoryContent ? (
        <div className="rounded-2xl border border-violet-500/20 bg-zinc-900/50 p-6 sm:p-8 space-y-6">
          {/* Audio Narrator Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-violet-500/20">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <select
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="rounded-xl border border-violet-500/20 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 max-w-xs"
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <select
                value={speechRate}
                onChange={(e) => setSpeechRate(e.target.value)}
                className="rounded-xl border border-violet-500/20 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
              >
                <option value="0.8">Speed 0.8x</option>
                <option value="1.0">Speed 1.0x</option>
                <option value="1.25">Speed 1.25x</option>
                <option value="1.5">Speed 1.5x</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleListenStory}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              {listeningStory ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {listeningStory ? 'Stop Listening' : 'Listen to Full Story'}
            </button>
          </div>

          {storyDraft.suggestedTitles?.length > 0 && (
            <div className="text-xs text-slate-400">
              <span className="font-semibold text-amber-400 uppercase tracking-wider mr-2">
                Title Suggestions:
              </span>
              {storyDraft.suggestedTitles.join(' • ')}
            </div>
          )}

          {storyDraft.logline && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">
                Logline
              </h3>
              <p className="text-base font-medium text-slate-100 leading-relaxed">
                {storyDraft.logline}
              </p>
            </div>
          )}

          {(storyDraft.detailedSynopsis || storyDraft.shortSynopsis) && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">
                Complete Story Synopsis
              </h3>
              <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-line">
                {storyDraft.detailedSynopsis || storyDraft.shortSynopsis}
              </p>
            </div>
          )}

          {(beginningText || middleText || endingText) && (
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Narrative Arc
              </h3>
              {beginningText && (
                <div className="rounded-xl border border-violet-500/20 bg-[#070514]/80 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                    Beginning
                  </p>
                  <p className="text-sm text-zinc-200 leading-relaxed">{beginningText}</p>
                </div>
              )}
              {middleText && (
                <div className="rounded-xl border border-violet-500/20 bg-[#070514]/80 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                    Middle
                  </p>
                  <p className="text-sm text-zinc-200 leading-relaxed">{middleText}</p>
                </div>
              )}
              {endingText && (
                <div className="rounded-xl border border-violet-500/20 bg-[#070514]/80 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                    Climax &amp; Resolution
                  </p>
                  <p className="text-sm text-zinc-200 leading-relaxed">{endingText}</p>
                </div>
              )}
            </div>
          )}

          {(storyDraft.mainConflict || storyDraft.themes) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-violet-500/20 text-sm">
              {storyDraft.mainConflict && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400 block mb-1">
                    Main Conflict
                  </span>
                  <p className="text-zinc-200">{storyDraft.mainConflict}</p>
                </div>
              )}
              {storyDraft.themes && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400 block mb-1">
                    Themes
                  </span>
                  <p className="text-zinc-200">{storyDraft.themes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title="No Story Generated Yet"
          description="Enter your movie idea above and click Generate Story to build your story bible."
        />
      )}
    </div>
  );
}
