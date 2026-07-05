import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { 
  Shield, Users, Activity, Target, TrendingUp, Award,
  BarChart3, Clock, AlertTriangle, CheckCircle, XCircle
} from 'lucide-react'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsRes, usersRes, sessionsRes] = await Promise.all([
        axios.get('/api/admin/stats'),
        axios.get('/api/admin/users'),
        axios.get('/api/admin/sessions')
      ])
      setStats(statsRes.data)
      setUsers(usersRes.data)
      setSessions(sessionsRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600"></div>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: BarChart3 },
    { id: 'users', label: 'Utilisateurs', icon: Users },
    { id: 'sessions', label: 'Sessions', icon: Activity },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-medical-100 rounded-xl flex items-center justify-center">
          <Shield className="w-6 h-6 text-medical-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panneau d'administration</h1>
          <p className="text-slate-500">Suivi des utilisateurs et des sessions</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-medical-600" />
            <span className="text-xs text-slate-500">Utilisateurs</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.totalUsers || 0}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-medical-600" />
            <span className="text-xs text-slate-500">Sessions</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.totalSessions || 0}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-medical-600" />
            <span className="text-xs text-slate-500">Actives</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.activeSessions || 0}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-alert-green" />
            <span className="text-xs text-slate-500">Corrects</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.correctDiagnoses || 0}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-medical-600" />
            <span className="text-xs text-slate-500">Taux reussite</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.successRate || 0}%</p>
        </div>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-medical-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="card">
          <h3 className="font-semibold text-slate-900 mb-4">Vue d'ensemble</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-slate-700 mb-3">Repartition des diagnostics</h4>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">Diagnostics corrects</span>
                    <span className="font-medium text-alert-green">{stats?.correctDiagnoses || 0}</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div className="bg-alert-green h-2 rounded-full" style={{
                      width: `${stats?.totalSessions ? (stats.correctDiagnoses / stats.totalSessions * 100) : 0}%`
                    }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">Diagnostics incorrects</span>
                    <span className="font-medium text-alert-red">
                      {(stats?.totalSessions || 0) - (stats?.correctDiagnoses || 0)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div className="bg-alert-red h-2 rounded-full" style={{
                      width: `${stats?.totalSessions ? ((stats.totalSessions - stats.correctDiagnoses) / stats.totalSessions * 100) : 0}%`
                    }} />
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-slate-700 mb-3">Score moyen</h4>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-full border-4 border-medical-200 flex items-center justify-center">
                  <span className="text-2xl font-bold text-medical-700">
                    {Math.round(stats?.averageScore || 0)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-slate-600">Score moyen des diagnostics</p>
                  <p className="text-xs text-slate-400">Base sur {stats?.totalSessions || 0} sessions</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card overflow-x-auto">
          <h3 className="font-semibold text-slate-900 mb-4">Liste des utilisateurs</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 font-medium text-slate-500">ID</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Nom</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Email</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Role</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Inscription</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-600">#{user.id}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{user.email}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user.role === 'admin' 
                        ? 'bg-purple-100 text-purple-700' 
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <p className="text-center py-8 text-slate-500">Aucun utilisateur inscrit</p>
          )}
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="card overflow-x-auto">
          <h3 className="font-semibold text-slate-900 mb-4">Sessions de simulation</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 font-medium text-slate-500">ID</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Utilisateur</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Scenario</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Statut</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Score</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Date</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map(session => (
                <tr key={session.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-600">#{session.id}</td>
                  <td className="py-3 px-4 text-slate-900">
                    {session.firstName} {session.lastName}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{session.scenarioId}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      session.status === 'active' 
                        ? 'bg-alert-yellow/10 text-alert-yellow' 
                        : session.diagnosisCorrect 
                          ? 'bg-alert-green/10 text-alert-green'
                          : 'bg-alert-red/10 text-alert-red'
                    }`}>
                      {session.status === 'active' ? 'En cours' : session.diagnosisCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {session.score !== null ? `${session.score}%` : '-'}
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(session.startTime).toLocaleDateString('fr-FR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sessions.length === 0 && (
            <p className="text-center py-8 text-slate-500">Aucune session enregistree</p>
          )}
        </div>
      )}
    </div>
  )
}
