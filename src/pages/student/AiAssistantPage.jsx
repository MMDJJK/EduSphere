import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bot, Send, Sparkles, BookOpen, FileQuestion, ListChecks, PlugZap, AlertCircle, Trash2 } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { getAiIntegrationStatus, sendAiStudyPrompt } from '../../services/aiService'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'

const MODES = [
  { id: 'qa', label: 'Ask Subject Question', icon: Bot },
  { id: 'explain', label: 'Explain Difficult Topic', icon: Sparkles },
  { id: 'summarize', label: 'Summarize Material', icon: BookOpen },
  { id: 'practice', label: 'Generate Practice Questions', icon: FileQuestion },
]

const QUICK_PROMPTS = [
  'Explain AVL tree LL and LR rotations with a small numerical example.',
  'Summarize key differences between BCNF and 3NF for exam answers.',
  'Generate 5 university-style short questions on Operating Systems Deadlocks.',
]

export function AiAssistantPage() {
  const { subjects, resources } = useAppData()
  const [searchParams] = useSearchParams()
  const preselectedId = searchParams.get('resourceId') || ''

  const [mode, setMode] = useState('explain')
  const [subject, setSubject] = useState(subjects[0])
  const [resourceId, setResourceId] = useState(preselectedId)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [messages, setMessages] = useState([])

  const aiStatus = getAiIntegrationStatus()
  const attachedResource = resources.find((r) => r.id === resourceId) || null

  useEffect(() => {
    if (attachedResource) {
      setSubject(attachedResource.subject)
    }
  }, [attachedResource])

  const handleSend = async (promptText = input) => {
    const clean = promptText.trim()
    if (!clean || sending) return

    const userMsg = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: clean,
      mode,
      subject,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setSending(true)

    try {
      const result = await sendAiStudyPrompt({
        prompt: clean,
        subject,
        mode,
        resourceContext: attachedResource,
        history: messages,
      })

      if (result.status === 'unconfigured') {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${Date.now() + 1}`,
            role: 'system_notice',
            content: result.message,
            endpoint: result.endpoint,
            payloadPreview: result.requestPayload,
          },
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${Date.now() + 1}`,
            role: 'assistant',
            content: result.reply,
            model: result.model,
          },
        ])
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now() + 1}`,
          role: 'error',
          content: err.message || 'Failed to reach AI backend endpoint.',
        },
      ])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            AI Study Assistant
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ask conceptual questions, summarize study notes, or generate exam practice sets via your configured AI backend.
          </p>
        </div>

        <Badge tone={aiStatus.configured ? 'emerald' : 'amber'}>
          <PlugZap className="h-3.5 w-3.5" />
          {aiStatus.configured ? 'Live AI Backend Connected' : 'API Integration Ready (Unconfigured)'}
        </Badge>
      </div>

      {/* Transparent API Connection Banner */}
      {!aiStatus.configured && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-500/10 p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">
              Backend AI Service Not Connected
            </p>
            <p className="leading-relaxed">
              This assistant is wired to <code className="font-mono bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 rounded">src/services/aiService.js</code> ({aiStatus.endpoint}). To keep answers honest, EduSphere does not simulate fake AI replies. Sending a prompt below lets you inspect the exact JSON request payload ready for your backend LLM service.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="surface-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Study Mode</h2>
            <div className="space-y-1.5">
              {MODES.map((m) => {
                const Icon = m.icon
                const active = mode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {m.label}
                  </button>
                )
              })}
            </div>

            <div className="pt-2 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Subject Context
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="input-field text-xs"
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Attach Study Material (Optional)
                </label>
                <select
                  value={resourceId}
                  onChange={(e) => setResourceId(e.target.value)}
                  className="input-field text-xs"
                >
                  <option value="">None (General Subject Query)</option>
                  {resources.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="surface-card p-5 space-y-2.5">
            <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ListChecks className="h-4 w-4 text-indigo-500" /> Sample Prompts
            </p>
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setInput(q)}
                className="w-full text-left rounded-xl border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs text-slate-600 dark:text-slate-300 hover:border-indigo-300 hover:bg-indigo-50/40 dark:hover:bg-slate-800 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </aside>

        {/* Chat Area */}
        <section className="lg:col-span-8 surface-card flex flex-col h-[600px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  EduSphere Study Copilot
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {subject} {attachedResource ? `• Context: ${attachedResource.title}` : ''}
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setMessages([])}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <div className="h-14 w-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ready for Focused Study Assistance
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Choose a study mode on the left, optionally attach a PDF resource, and enter your question below to call the AI backend service.
                </p>
              </div>
            ) : (
              messages.map((m) => {
                if (m.role === 'user') {
                  return (
                    <div key={m.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-3 text-sm text-white shadow-sm">
                        <p className="text-[10px] uppercase tracking-wider text-indigo-200 mb-1 font-semibold">
                          {m.mode} • {m.subject}
                        </p>
                        <p className="leading-relaxed">{m.content}</p>
                      </div>
                    </div>
                  )
                }

                if (m.role === 'system_notice') {
                  return (
                    <div key={m.id} className="flex justify-start">
                      <div className="max-w-[90%] rounded-2xl border border-amber-200 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-500/10 p-4 text-xs space-y-2.5">
                        <p className="font-bold text-amber-900 dark:text-amber-200">
                          AI Backend Endpoint Required ({m.endpoint})
                        </p>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {m.content}
                        </p>
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                            Outgoing API Request Payload Contract:
                          </p>
                          <pre className="rounded-xl bg-slate-900 text-slate-100 p-3 text-[11px] overflow-x-auto font-mono">
                            {JSON.stringify(m.payloadPreview, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )
                }

                return (
                  <div key={m.id} className="flex justify-start">
                    <div
                      className={`max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-3 text-sm ${
                        m.role === 'error'
                          ? 'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-500/10 dark:text-rose-200'
                          : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="border-t border-slate-100 dark:border-slate-800 p-3.5 flex items-center gap-2.5 bg-white dark:bg-slate-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask to ${mode} a ${subject} topic...`}
              className="input-field flex-1"
            />
            <Button type="submit" loading={sending} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
              Send
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}
