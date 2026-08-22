import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { STORAGE_KEYS } from './config'
import type { JobRequirement, Resume } from './types'
import { useLocalStorage, generateId } from './hooks/useLocalStorage'
import { DEMO_JOB, DEMO_RESUMES } from './lib/demoData'

interface AppStore {
  jobs: JobRequirement[]
  resumes: Resume[]
  activeJobId: string | null
  activeJob: JobRequirement | null
  saveJob: (job: JobRequirement) => void
  deleteJob: (id: string) => void
  setActiveJobId: (id: string) => void
  addResumes: (resumes: Resume[]) => void
  updateResume: (id: string, patch: Partial<Resume>) => void
  removeResume: (id: string) => void
  clearResumes: () => void
  loadDemo: () => void
  clearAll: () => void
  resetDemo: () => void
  autoScoreRequested: boolean
  setAutoScoreRequested: (v: boolean) => void
}

const StoreContext = createContext<AppStore | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useLocalStorage<JobRequirement[]>(STORAGE_KEYS.jobs, [])
  const [resumes, setResumes] = useLocalStorage<Resume[]>(STORAGE_KEYS.resumes, [])
  const [activeJobId, setActiveJobId] = useLocalStorage<string | null>(
    STORAGE_KEYS.activeJob,
    null,
  )
  const [seeded, setSeeded] = useLocalStorage<boolean>(STORAGE_KEYS.seeded, false)
  const [autoScoreRequested, setAutoScoreRequested] = useState(false)

  // 首次访问自动载入演示数据，保证打开即有内容可演示
  useEffect(() => {
    if (!seeded) {
      setJobs((prev) => (prev.length === 0 ? [DEMO_JOB] : prev))
      setResumes((prev) => (prev.length === 0 ? DEMO_RESUMES : prev))
      setActiveJobId((prev) => prev ?? DEMO_JOB.id)
      setSeeded(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value = useMemo<AppStore>(() => {
    const activeJob = jobs.find((j) => j.id === activeJobId) ?? jobs[0] ?? null
    return {
      jobs,
      resumes,
      activeJobId,
      activeJob,
      saveJob: (job) => {
        setJobs((prev) => {
          const idx = prev.findIndex((j) => j.id === job.id)
          if (idx >= 0) {
            const next = [...prev]
            next[idx] = job
            return next
          }
          return [...prev, job]
        })
      },
      deleteJob: (id) => {
        setJobs((prev) => prev.filter((j) => j.id !== id))
        setActiveJobId((prev) => (prev === id ? null : prev))
      },
      setActiveJobId,
      addResumes: (list) => setResumes((prev) => [...list, ...prev]),
      updateResume: (id, patch) =>
        setResumes((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r))),
      removeResume: (id) => setResumes((prev) => prev.filter((r) => r.id !== id)),
      clearResumes: () => setResumes([]),
      loadDemo: () => {
        const job = { ...DEMO_JOB, id: generateId('job'), createdAt: Date.now(), updatedAt: Date.now() }
        const demo = DEMO_RESUMES.map((r) => ({ ...r, id: generateId('resume'), createdAt: Date.now() }))
        setJobs((prev) => [...prev, job])
        setResumes((prev) => [...demo, ...prev])
        setActiveJobId(job.id)
      },
      clearAll: () => {
        setJobs([])
        setResumes([])
        setActiveJobId(null)
        setSeeded(true)
      },
      resetDemo: () => {
        setJobs([{ ...DEMO_JOB, createdAt: Date.now(), updatedAt: Date.now() }])
        setResumes(
          DEMO_RESUMES.map((r) => ({
            ...r,
            status: 'parsed' as const,
            result: undefined,
            parsed: undefined,
            createdAt: Date.now(),
          })),
        )
        setActiveJobId(DEMO_JOB.id)
        setAutoScoreRequested(true)
      },
      autoScoreRequested,
      setAutoScoreRequested,
    }
  }, [jobs, resumes, activeJobId, autoScoreRequested, setJobs, setResumes, setActiveJobId, setSeeded])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useAppStore(): AppStore {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useAppStore 必须在 AppStoreProvider 内使用')
  return ctx
}
