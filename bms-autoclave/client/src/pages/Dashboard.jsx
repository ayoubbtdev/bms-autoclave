import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { 
  User, Activity, Target, TrendingUp, Award, Clock,
  PlayCircle, BookOpen, CheckCircle, BarChart3
} from 'lucide-react'

export default function Dashboard() {
  const { user } = useAuth()
  const [progress, setProgress] = useState([])
  const [sessions, setSessions] = useState([])
  const [stats, setStats] = useState({
    totalSessions: 0,
    correctDiagnoses: 0,
    trainingProgress: 0,
    averageScore: 0
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [progressRes, sessionsRes] = await Promise.all([
        axios.get('/api/progress'),
        axios.get('/api/sessions')
      ])
      setProgress(progressRes.data)

      const completedModules = progressRes.data.filter(p => p.completed).length
      const totalModules = 4

      setStats({
        totalSessions: 0,
        correctDiagnoses: 0,
        trainingProgress: totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0,
        averageScore: 0
      })
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-medical-100 rounded-2xl flex items-center justify-center">
          <User className="w-8 h-8 text-medical-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Bonjour, {user?.firstName} {user?.lastName}
          </h1>
          <p className="text-slate-500">Voici votre progression dans la formation</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-medical-100 rounded-lg flex items-center justify-center">
              <PlayCircle className="w-5 h-5 text-medical-600" />
            </div>
            <span className="text-sm text-slate-500">Simulations</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.totalSessions}</p>
          <p className="text-xs text-slate-400 mt-1">sessions realisees</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-alert-green/10 rounded-lg flex items-center justify-center">
              <Target className="w-5 h-5 text-alert-green" />
            </div>
            <span className="text-sm text-slate-500">Diagnostics corrects</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.correctDiagnoses}</p>
          <p className="text-xs text-slate-400 mt-1">pannes identifiees</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-alert-yellow/10 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-alert-yellow" />
            </div>
            <span className="text-sm text-slate-500">Formation</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.trainingProgress}%</p>
          <p className="text-xs text-slate-400 mt-1">modules completes</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-sm text-slate-500">Score moyen</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.averageScore}%</p>
          <p className="text-xs text-slate-400 mt-1">sur les diagnostics</p>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-medical-600" />
          Progression de la formation
        </h3>
        <div className="w-full bg-slate-200 rounded-full h-4 mb-3">
          <div
            className="bg-medical-600 h-4 rounded-full transition-all duration-500"
            style={{ width: `${stats.trainingProgress}%` }}
          />
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">{progress.filter(p => p.completed).length} / 4 modules</span>
          <span className="font-medium text-medical-600">{stats.trainingProgress}%</span>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-medical-600" />
          Activite recente
        </h3>

        {progress.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="mb-2">Aucune activite pour le moment</p>
            <p className="text-sm">Commencez par la formation ou le simulateur !</p>
          </div>
        ) : (
          <div className="space-y-3">
            {progress.map((p, i) => (
              <div key={i} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                <div className="w-10 h-10 bg-medical-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-medical-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900">Module {p.moduleId}</p>
                  <p className="text-sm text-slate-500">
                    {p.completed ? 'Complete' : 'En cours'} - Score : {p.score}%
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(p.completedAt).toLocaleDateString('fr-FR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
