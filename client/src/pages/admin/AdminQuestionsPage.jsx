import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import QuestionFormModal from '../../components/QuestionFormModal.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  createAdminQuestion,
  deleteAdminQuestion,
  fetchAdminQuestions,
  updateAdminQuestion,
} from '../../services/adminService.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingQuestion, setDeletingQuestion] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminQuestions({
        limit: 100,
        search: search.trim() || undefined,
        difficulty: difficultyFilter !== 'all' ? difficultyFilter : undefined,
        isActive: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setQuestions(data.questions || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load questions.'));
    } finally {
      setLoading(false);
    }
  }, [search, difficultyFilter, statusFilter]);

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
      await loadQuestions();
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
      await loadQuestions();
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Question Bank
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, activate, or remove questions in the examination pool.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Question
        </button>
      </div>

      <Alert variant="error" message={error} />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search question text..."
            aria-label="Search questions"
            className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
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
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading question bank..." />
      ) : questions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-900">
            No questions match your filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add a new question or clear your search filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <article
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {q.category}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                      {q.difficulty}
                    </span>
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingQuestion(q)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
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
