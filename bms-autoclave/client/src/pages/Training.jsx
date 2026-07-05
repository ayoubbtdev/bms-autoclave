import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { BookOpen, Clock, ChevronRight, CheckCircle, Circle, Lock } from 'lucide-react'

export default function Training() {
  const [modules, setModules] = useState([])
  const [progress, setProgress] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchModules()
    fetchProgress()
  }, [])

  const fetchModules = async () => {
    try {
      const res = await axios.get('/api/training')
      setModules(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchProgress = async () => {
    try {
      const res = await axios.get('/api/progress')
      setProgress(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const isCompleted = (moduleId) => {
    return progress.some(p => p.moduleId === moduleId && p.completed)
  }

  const getModuleScore = (moduleId) => {
    const p = progress.find(p => p.moduleId === moduleId)
    return p?.score || 0
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Formation interactive</h1>
        <p className="text-slate-600 max-w-2xl mx-auto">
          Maitrisez le fonctionnement de l autoclave avant de passer au simulateur de depannage.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {modules.map((module, index) => {
          const completed = isCompleted(module.id)
          const score = getModuleScore(module.id)
          const isLocked = index > 0 && !isCompleted(modules[index - 1]?.id)

          return (
            <div
              key={module.id}
              className={`card card-hover relative ${isLocked ? 'opacity-60' : ''}`}
            >
              {completed && (
                <div className="absolute top-4 right-4">
                  <CheckCircle className="w-6 h-6 text-alert-green" />
                </div>
              )}

              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  completed ? 'bg-alert-green/10' : isLocked ? 'bg-slate-100' : 'bg-medical-100'
                }`}>
                  {isLocked ? (
                    <Lock className="w-6 h-6 text-slate-400" />
                  ) : (
                    <BookOpen className={`w-6 h-6 ${completed ? 'text-alert-green' : 'text-medical-600'}`} />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-slate-900 mb-1">{module.title}</h3>
                  <p className="text-sm text-slate-600 mb-3">{module.description}</p>

                  <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {module.duration}
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      {module.sections?.length || 0} sections
                    </span>
                  </div>

                  {completed && score > 0 && (
                    <div className="mb-3">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-slate-500">Score :</span>
                        <span className="font-semibold text-alert-green">{score}%</span>
                      </div>
                    </div>
                  )}

                  {isLocked ? (
                    <div className="text-sm text-slate-400 flex items-center gap-1">
                      <Lock className="w-4 h-4" />
                      Terminez le module precedent pour debloquer
                    </div>
                  ) : (
                    <Link
                      to={`/training/${module.id}`}
                      className="inline-flex items-center gap-2 text-medical-600 font-medium text-sm hover:underline"
                    >
                      {completed ? 'Revoir le module' : 'Commencer le module'}
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <h3 className="font-semibold text-slate-900 mb-4">Votre progression</h3>
        <div className="w-full bg-slate-200 rounded-full h-3 mb-2">
          <div
            className="bg-medical-600 h-3 rounded-full transition-all duration-500"
            style={{
              width: `${modules.length > 0 ? (progress.filter(p => p.completed).length / modules.length * 100) : 0}%`
            }}
          />
        </div>
        <p className="text-sm text-slate-500">
          {progress.filter(p => p.completed).length} / {modules.length} modules completes
        </p>
      </div>
    </div>
  )
}
