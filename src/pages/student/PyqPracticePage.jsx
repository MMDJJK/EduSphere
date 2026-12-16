import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileCheck2,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  Clock,
} from 'lucide-react'
import { INITIAL_PYQ_PAPERS, PYQ_QUIZZES } from '../../data/mockData'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { triggerResourceDownload } from '../../utils/pdfGenerator'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'

export function PyqPracticePage() {
  const { resources, recordResourceDownload } = useAppData()
  const { showToast } = useToast()

  const [subjectFilter, setSubjectFilter] = useState('All')
  const [semesterFilter, setSemesterFilter] = useState('All')
  const [activeQuizId, setActiveQuizId] = useState(PYQ_QUIZZES[0].id)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const filteredPapers = useMemo(() => {
    return INITIAL_PYQ_PAPERS.filter((p) => {
      if (subjectFilter !== 'All' && p.subject !== subjectFilter) return false
      if (semesterFilter !== 'All' && p.semester !== semesterFilter) return false
      return true
    })
  }, [subjectFilter, semesterFilter])

  const activeQuiz = useMemo(
    () => PYQ_QUIZZES.find((q) => q.id === activeQuizId) || PYQ_QUIZZES[0],
    [activeQuizId]
  )

  const score = useMemo(() => {
    return activeQuiz.questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    )
  }, [activeQuiz, answers])

  const handleSelectQuiz = (quizId) => {
    setActiveQuizId(quizId)
    setAnswers({})
    setSubmitted(false)
  }

  const handleSubmitQuiz = () => {
    setSubmitted(true)
    showToast({
      type: 'success',
      title: 'Quiz Submitted',
      message: `You scored ${score} out of ${activeQuiz.questions.length}!`,
    })
  }

  const handleDownloadPaper = (paper) => {
    const linked = resources.find((r) => r.id === paper.resourceId) || {
      title: paper.title,
      subject: paper.subject,
      semester: paper.semester,
      category: 'Previous Year Question Papers',
      format: 'PDF',
    }
    if (linked.id) recordResourceDownload(linked.id)
    triggerResourceDownload(linked)
    showToast({ type: 'success', title: 'PYQ Paper Downloaded', message: paper.title })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          PYQ Practice Zone
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Browse previous year university question papers and test your readiness with interactive mock quizzes.
        </p>
      </div>

      {/* Previous Year Papers Archive */}
      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileCheck2 className="h-4.5 w-4.5 text-indigo-500" />
            University Question Papers
          </h2>

          <div className="flex flex-wrap gap-2">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="input-field w-auto text-xs"
            >
              <option value="All">All Subjects</option>
              {[...new Set(INITIAL_PYQ_PAPERS.map((p) => p.subject))].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="input-field w-auto text-xs"
            >
              <option value="All">All Semesters</option>
              <option value="Semester 4">Semester 4</option>
              <option value="Semester 5">Semester 5</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPapers.map((paper) => (
            <div
              key={paper.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-indigo-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge tone="violet">{paper.semester}</Badge>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {paper.year} • {paper.totalMarks} Marks
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{paper.title}</h3>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">{paper.subject}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {paper.duration}
                </span>
                <div className="flex items-center gap-2">
                  <Link to={`/resources/${paper.resourceId}`}>
                    <Button variant="secondary" size="sm">
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={() => handleDownloadPaper(paper)}>
                    <Download className="h-3.5 w-3.5" /> PDF
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Practice Quiz */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Interactive PYQ Mock Quiz
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a subject paper quiz below and submit to review verified solutions.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {PYQ_QUIZZES.map((quiz) => (
              <button
                key={quiz.id}
                type="button"
                onClick={() => handleSelectQuiz(quiz.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeQuizId === quiz.id
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
                }`}
              >
                {quiz.subject}
              </button>
            ))}
          </div>
        </div>

        {submitted && (
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Score: {score} / {activeQuiz.questions.length} (
                  {Math.round((score / activeQuiz.questions.length) * 100)}%)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Review each question’s highlighted answer and explanation below.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAnswers({})
                setSubmitted(false)
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
            </Button>
          </div>
        )}

        <div className="space-y-4">
          {activeQuiz.questions.map((q, qIdx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {qIdx + 1}. {q.question}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const chosen = answers[q.id] === optIdx
                  const correct = q.correctIndex === optIdx

                  let cls =
                    'border-slate-200 dark:border-slate-700 hover:border-indigo-300 text-slate-700 dark:text-slate-200'
                  if (submitted) {
                    if (correct) {
                      cls =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                    } else if (chosen && !correct) {
                      cls =
                        'border-rose-400 bg-rose-50 dark:bg-rose-500/15 text-rose-900 dark:text-rose-200'
                    }
                  } else if (chosen) {
                    cls =
                      'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200'
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${cls}`}
                    >
                      <span>{opt}</span>
                      {submitted && correct && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                      {submitted && chosen && !correct && (
                        <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>

              {submitted && (
                <p className="rounded-xl bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-bold text-slate-900 dark:text-white">Explanation: </span>
                  {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        {!submitted && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Answered {Object.keys(answers).length} of {activeQuiz.questions.length} questions
            </span>
            <Button onClick={handleSubmitQuiz} size="lg">
              Submit Practice Quiz
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
