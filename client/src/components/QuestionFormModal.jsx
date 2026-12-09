import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import Alert from './Alert.jsx';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const CATEGORY_SUGGESTIONS = [
  'Class 10 - Mathematics',
  'Class 10 - Science',
  'Class 10 - English',
  'Class 10 - General Knowledge',
  'Class 10 - Social Studies',
  'Class 12 - Mathematics',
  'Class 12 - Science',
  'Class 12 - English',
  'Class 12 - General Knowledge',
  'JavaScript',
  'React',
  'Node.js',
  'Express',
  'MongoDB',
  'REST APIs',
  'Backend Concepts',
];

const EMPTY_FORM = {
  questionText: '',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  explanation: '',
  category: 'JavaScript',
  difficulty: 'medium',
  isActive: true,
};

export default function QuestionFormModal({
  open,
  initialQuestion,
  submitting,
  error,
  onSubmit,
  onClose,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setLocalError('');
    if (initialQuestion) {
      setForm({
        questionText: initialQuestion.questionText || '',
        options:
          initialQuestion.options?.length === 4
            ? [...initialQuestion.options]
            : ['', '', '', ''],
        correctOptionIndex: initialQuestion.correctOptionIndex ?? 0,
        explanation: initialQuestion.explanation || '',
        category: initialQuestion.category || 'JavaScript',
        difficulty: initialQuestion.difficulty || 'medium',
        isActive: initialQuestion.isActive ?? true,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [initialQuestion, open]);

  if (!open) return null;

  function handleOptionChange(index, value) {
    setForm((prev) => {
      const nextOptions = [...prev.options];
      nextOptions[index] = value;
      return { ...prev, options: nextOptions };
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setLocalError('');

    if (form.questionText.trim().length < 5) {
      setLocalError('Question text must be at least 5 characters.');
      return;
    }
    if (form.options.some((opt) => !opt.trim())) {
      setLocalError('All four answer options are required.');
      return;
    }
    if (form.explanation.trim().length < 3) {
      setLocalError('Please provide a short explanation.');
      return;
    }
    if (form.category.trim().length < 2) {
      setLocalError('Category must be at least 2 characters.');
      return;
    }

    onSubmit({
      questionText: form.questionText.trim(),
      options: form.options.map((o) => o.trim()),
      correctOptionIndex: Number(form.correctOptionIndex),
      explanation: form.explanation.trim(),
      category: form.category.trim(),
      difficulty: form.difficulty,
      isActive: Boolean(form.isActive),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-modal-title"
    >
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h2
            id="question-modal-title"
            className="text-lg font-bold text-slate-900"
          >
            {initialQuestion ? 'Edit Question' : 'Add New Question'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close question form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <Alert variant="error" message={localError || error} className="mb-5" />

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label
              htmlFor="q-text"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Question Text
            </label>
            <textarea
              id="q-text"
              rows={3}
              value={form.questionText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, questionText: e.target.value }))
              }
              placeholder="Enter a clear, unambiguous multiple-choice question..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Options (select the correct answer)
            </span>
            <div className="space-y-2.5">
              {form.options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="correctOptionIndex"
                    id={`correct-opt-${idx}`}
                    checked={form.correctOptionIndex === idx}
                    onChange={() =>
                      setForm((prev) => ({ ...prev, correctOptionIndex: idx }))
                    }
                    className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    aria-label={`Mark option ${OPTION_LETTERS[idx]} as correct`}
                  />
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                    {OPTION_LETTERS[idx]}
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${OPTION_LETTERS[idx]}`}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="q-category"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Category
              </label>
              <input
                id="q-category"
                list="category-suggestions"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <datalist id="category-suggestions">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="q-difficulty"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Difficulty
              </label>
              <select
                id="q-difficulty"
                value={form.difficulty}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, difficulty: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Active in exam pool
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="q-explanation"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Explanation
            </label>
            <textarea
              id="q-explanation"
              rows={2}
              value={form.explanation}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, explanation: e.target.value }))
              }
              placeholder="Explain why the selected option is correct..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : initialQuestion
                  ? 'Save Changes'
                  : 'Create Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
