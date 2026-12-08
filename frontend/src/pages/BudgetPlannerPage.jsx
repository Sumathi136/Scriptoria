import { Info, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const CATEGORIES = [
  'Cast',
  'Crew',
  'Locations',
  'Equipment',
  'Props',
  'Costumes',
  'Transport',
  'Food & Accommodation',
  'Art Department',
  'Special Effects',
  'Post-Production',
  'Contingency',
];

export default function BudgetPlannerPage() {
  const { projectId } = useParams();
  const { getProject, fetchProjectById } = useProjects();
  const { addToast } = useToast();
  const project = getProject(projectId);

  const [currency, setCurrency] = useState('USD');
  const [productionDays, setProductionDays] = useState(12);
  const [newCategory, setNewCategory] = useState('Cast');
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (projectId) {
      fetchProjectById(projectId).catch(() => {});
    }
  }, [projectId, fetchProjectById]);

  useEffect(() => {
    if (project?.productionPlan) {
      setCurrency(project.productionPlan.currency || 'USD');
      setProductionDays(project.productionPlan.productionDays || 12);
    }
  }, [project?.productionPlan?.currency, project?.productionPlan?.productionDays]);

  if (!project) {
    return <EmptyState title="Project Not Found" description="Select a valid project." />;
  }

  const items = project.productionPlan?.budgetItems || project.budget?.items || [];
  const total = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const handleGenerateBudget = async () => {
    setError('');
    setGenerating(true);
    try {
      await api.post('/generate/budget', {
        projectId: project.id,
        currency,
        productionDays: Number(productionDays) || 12,
      });
      await fetchProjectById(project.id);
      addToast('Illustrative budget estimate generated!', 'success');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate budget.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const saveBudgetItems = async (nextItems) => {
    const nextTotal = nextItems.reduce((s, i) => s + Number(i.amount || 0), 0);
    await api.put(`/projects/${project.id}/production`, {
      currency,
      productionDays: Number(productionDays) || 12,
      budgetItems: nextItems,
      estimatedBudget: nextTotal,
    });
    await fetchProjectById(project.id);
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newDesc.trim() || !newAmount) return;
    const item = {
      id: `b-${Date.now()}`,
      category: newCategory,
      description: newDesc.trim(),
      amount: Number(newAmount),
      isAssumption: false,
    };
    try {
      await saveBudgetItems([...items, item]);
      setNewDesc('');
      setNewAmount('');
      addToast('Budget line item added.', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to save item.', 'error');
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await saveBudgetItems(items.filter((i) => i.id !== id));
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to delete item.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Module 10 • Budget Estimation
          </p>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            {project.title} — Production Budget
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-right">
            <p className="text-xs text-amber-300">Estimated Total ({currency})</p>
            <p className="text-2xl font-bold text-amber-400">
              {currency} {total.toLocaleString()}
            </p>
          </div>
          <button
            onClick={handleGenerateBudget}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 text-sm font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> AI Estimate
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p>
          <strong>Illustrative Estimate Notice:</strong> Items marked as assumptions are
          illustrative planning estimates, not verified market quotations. Update rates with your
          local currency and actual vendor quotes.
        </p>
      </div>

      <ErrorMessage message={error} />

      {generating && <LoadingSpinner label="Calculating 12-category illustrative budget..." />}

      {/* Add Expense Form */}
      <form
        onSubmit={handleAddItem}
        className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs text-slate-400 mb-1">Category</label>
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="w-full rounded-xl border border-violet-500/20 bg-zinc-950 px-3 py-2 text-sm text-slate-100"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Description</label>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="e.g., Camera package rental (5 days)"
            className="w-full rounded-xl border border-violet-500/20 bg-zinc-950 px-3 py-2 text-sm text-slate-100"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1">Amount ({currency})</label>
            <input
              type="number"
              min="0"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="2500"
              className="w-full rounded-xl border border-violet-500/20 bg-zinc-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center gap-1 cursor-pointer self-end"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </form>

      {/* Budget Table */}
      <div className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#070514]/85 border-b border-violet-500/20 text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[#0e0b22]/90">
                  <td className="px-5 py-3 font-medium text-amber-300">{item.category}</td>
                  <td className="px-5 py-3 text-zinc-200">{item.description}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        item.isAssumption
                          ? 'bg-zinc-800 text-slate-400'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {item.isAssumption ? 'AI Assumption' : 'User Entry'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-slate-100">
                    {currency} {Number(item.amount).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
