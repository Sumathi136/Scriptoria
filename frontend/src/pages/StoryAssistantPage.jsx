import { Bot, RefreshCw, Send, Sparkles, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const SUGGESTED_QUESTIONS = [
  'What is the main theme of my film?',
  'Who is the protagonist and what is their motivation?',
  'Which scenes contain the antagonist?',
  'Suggest improvements to the climax.',
];

export default function StoryAssistantPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const messages = project.chatHistory || [];

  const handleReindex = async () => {
    setIndexing(true);
    setError('');
    try {
      const res = await api.post(`/projects/${project.id}/assistant/index`);
      addToast(`Indexed ${res.data.indexedChunks} project chunks into ChromaDB.`, 'success');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to index project.';
      setError(msg);
    } finally {
      setIndexing(false);
    }
  };

  const handleSend = async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setError('');
    setInput('');
    setSending(true);

    try {
      await api.post(`/projects/${project.id}/assistant/chat`, { message: trimmed });
      await fetchProjectById(project.id);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Assistant request failed.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] max-w-4xl mx-auto rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 overflow-hidden">
      <div className="px-6 py-4 border-b border-violet-500/20 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Bot className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-100">
              AI Story Assistant — {project.title}
            </h1>
            <p className="text-xs text-slate-400">
              Project-scoped RAG (ChromaDB + Hugging Face + Groq)
            </p>
          </div>
        </div>

        <button
          onClick={handleReindex}
          disabled={indexing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-700 hover:border-violet-400/45 text-xs text-slate-300 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${indexing ? 'animate-spin text-amber-400' : ''}`} />
          {indexing ? 'Indexing...' : 'Sync Index'}
        </button>
      </div>

      {error && (
        <div className="px-6 pt-3">
          <ErrorMessage message={error} />
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <p className="text-sm text-zinc-500 text-center py-8">
            Ask any question about &ldquo;{project.title}&rdquo;. Answers are grounded in your
            saved story, characters, and screenplay.
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role !== 'user' && (
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-amber-500 text-zinc-950 font-medium'
                  : 'bg-zinc-950 border border-violet-500/20 text-zinc-200'
              }`}
            >
              {msg.message}
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-slate-300" />
              </div>
            )}
          </div>
        ))}
        {sending && <p className="text-xs text-zinc-500 animate-pulse">Retrieving context &amp; thinking...</p>}
      </div>

      <div className="px-6 py-3 border-t border-violet-500/15 bg-zinc-950/60 space-y-3">
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              disabled={sending}
              className="text-xs px-3 py-1 rounded-full border border-violet-500/20 hover:border-violet-400/45 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask anything about "${project.title}"...`}
            className="flex-1 rounded-xl border border-violet-500/20 bg-zinc-950 px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
