import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import QuestionFormModal from '../../components/QuestionFormModal.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  createAdminQuestion,
  deleteAdminQuestion,
  fetchAdminCategoryAnalytics,
  fetchAdminQuestions,
  updateAdminQuestion,
} from '../../services/adminService.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingQuestion, setDeletingQuestion] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const catData = await fetchAdminCategoryAnalytics();
      setCategories(
        (catData.categories || [])
          .map((c) => c.category)
          .filter(Boolean)
      );
    } catch {
      // Non-blocking
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminQuestions({
        page,
        limit: 50,
        search: search.trim() || undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        difficulty: difficultyFilter !== 'all' ? difficultyFilter : undefined,
        isActive: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setQuestions(data.questions || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load questions.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, difficultyFilter, statusFilter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  function openCreateModal() {
    setEditingQuestion(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(question) {
    setEditingQuestion(question);
    setFormError('');
    setFormOpen(true);
  }

  async function handleSaveQuestion(payload) {
    setFormSubmitting(true);
    setFormError('');
    try {
      if (editingQuestion) {
        await updateAdminQuestion(editingQuestion.id, payload);
      } else {
        await createAdminQuestion(payload);
      }
      setFormOpen(false);
      await Promise.all([loadQuestions(), loadCategories()]);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to save question.'));
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleToggleActive(question) {
    setError('');
    try {
      await updateAdminQuestion(question.id, { isActive: !question.isActive });
      setQuestions((prev) =>
        prev.map((item) =>
          item.id === question.id
            ? { ...item, isActive: !question.isActive }
            : item
        )
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update question status.'));
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingQuestion) return;
    setDeleting(true);
    setError('');
    try {
      await deleteAdminQuestion(deletingQuestion.id);
      setDeletingQuestion(null);
      await Promise.all([loadQuestions(), loadCategories()]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete question.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Question Bank
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, activate, or remove questions in the examination pool ({pagination.total} total).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="examly-btn-primary self-start"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Question
        </button>
      </div>

      <Alert variant="error" message={error} />

      {/* Filter Bar */}
      <div className="examly-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search question text..."
            aria-label="Search questions"
            className="examly-input py-2 pl-10"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by difficulty"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="true">Active only</option>
            <option value="false">Inactive only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading question bank..." />
      ) : questions.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No questions match your filters"
          description="Add a new question or clear your active search and category filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setDifficultyFilter('all');
                setStatusFilter('all');
                setPage(1);
              }}
              className="examly-btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <article key={q.id} className="examly-card p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {q.category}
                    </span>
                    <StatusBadge variant={q.difficulty} label={q.difficulty} />
                    <button
                      type="button"
                      onClick={() => handleToggleActive(q)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                        q.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {q.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <h2 className="text-base font-semibold text-slate-900">
                    {q.questionText}
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingQuestion(q)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, idx) => {
                  const isCorrect = idx === q.correctOptionIndex;
                  return (
                    <div
                      key={`${q.id}-opt-${idx}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm ${
                        isCorrect
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                          : 'border-slate-200 bg-slate-50/50 text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-bold">{OPTION_LETTERS[idx]}.</span>
                        <span>{opt}</span>
                      </span>
                      {isCorrect ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-600"
                          aria-label="Correct option"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Explanation: </span>
                {q.explanation}
              </p>
            </article>
          ))}

          {pagination.totalPages > 1 ? (
            <div className="examly-card overflow-hidden">
              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          ) : null}
        </div>
      )}

      <QuestionFormModal
        open={formOpen}
        initialQuestion={editingQuestion}
        submitting={formSubmitting}
        error={formError}
        onSubmit={handleSaveQuestion}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmModal
        open={Boolean(deletingQuestion)}
        title="Delete Question?"
        description="This removes the question from the question bank. Existing student attempt snapshots remain intact."
        confirmLabel="Delete Question"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingQuestion(null)}
      />
    </div>
  );
}
