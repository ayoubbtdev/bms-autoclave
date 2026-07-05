import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { ArrowLeft, ChevronRight, ChevronLeft, CheckCircle, BookOpen, Lightbulb } from 'lucide-react'

export default function TrainingModule() {
  const { moduleId } = useParams()
  const navigate = useNavigate()
  const [module, setModule] = useState(null)
  const [currentSection, setCurrentSection] = useState(0)
  const [loading, setLoading] = useState(true)
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    fetchModule()
  }, [moduleId])

  const fetchModule = async () => {
    try {
      const res = await axios.get(`/api/training/${moduleId}`)
      setModule(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = async () => {
    try {
      await axios.post('/api/progress', {
        moduleId,
        completed: true,
        score: 100
      })
      setCompleted(true)
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600"></div>
      </div>
    )
  }

  if (!module) return null

  const sections = module.sections || []
  const current = sections[currentSection]

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/training')}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{module.title}</h1>
          <p className="text-sm text-slate-500">{module.duration}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {sections.map((_, i) => (
          <div
            key={i}
            className={`flex-1 h-2 rounded-full transition-colors ${
              i <= currentSection ? 'bg-medical-600' : 'bg-slate-200'
            }`}
          />
        ))}
      </div>

      {current && (
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-medical-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-medical-600" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900">{current.title}</h2>
          </div>

          <div className="prose prose-slate max-w-none">
            <p className="text-slate-700 leading-relaxed mb-6">{current.content}</p>

            {current.keyPoints && (
              <div className="bg-medical-50 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-5 h-5 text-medical-600" />
                  <h3 className="font-semibold text-medical-800">Points cles a retenir</h3>
                </div>
                <ul className="space-y-3">
                  {current.keyPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-medical-500 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-700">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentSection(Math.max(0, currentSection - 1))}
          disabled={currentSection === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Precedent
        </button>

        <span className="text-sm text-slate-500">
          Section {currentSection + 1} / {sections.length}
        </span>

        {currentSection < sections.length - 1 ? (
          <button
            onClick={() => setCurrentSection(currentSection + 1)}
            className="flex items-center gap-2 px-4 py-2 bg-medical-600 text-white rounded-lg hover:bg-medical-700 transition-colors"
          >
            Suivant
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleComplete}
            disabled={completed}
            className="flex items-center gap-2 px-4 py-2 bg-alert-green text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
          >
            <CheckCircle className="w-4 h-4" />
            {completed ? 'Module complete !' : 'Terminer le module'}
          </button>
        )}
      </div>
    </div>
  )
}
