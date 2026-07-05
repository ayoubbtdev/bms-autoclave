import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { 
  PlayCircle, AlertTriangle, Clock, BarChart3, 
  Zap, Wrench, Activity, Filter, ChevronRight 
} from 'lucide-react'

export default function Simulator() {
  const [scenarios, setScenarios] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchScenarios()
  }, [])

  const fetchScenarios = async () => {
    try {
      const res = await axios.get('/api/scenarios')
      setScenarios(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filteredScenarios = filter === 'all' 
    ? scenarios 
    : scenarios.filter(s => s.difficulty === filter || s.category === filter)

  const difficultyColors = {
    facile: 'bg-alert-green/10 text-alert-green border-alert-green/20',
    moyen: 'bg-alert-yellow/10 text-alert-yellow border-alert-yellow/20',
    difficile: 'bg-alert-orange/10 text-alert-orange border-alert-orange/20'
  }

  const categoryIcons = {
    electrique: Zap,
    mecanique: Wrench,
    capteur: Activity,
    electronique: AlertTriangle,
    thermique: Activity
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
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Simulateur de depannage</h1>
        <p className="text-slate-600 max-w-2xl mx-auto">
          Un scenario de panne est genere. Vous devez diagnostiquer la panne 
          en effectuant les controles de votre choix. Le simulateur ne vous donnera jamais la solution directement.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 justify-center">
        <span className="text-sm text-slate-500 flex items-center gap-1">
          <Filter className="w-4 h-4" />
          Filtrer :
        </span>
        {[
          { key: 'all', label: 'Tous' },
          { key: 'facile', label: 'Facile' },
          { key: 'moyen', label: 'Moyen' },
          { key: 'difficile', label: 'Difficile' },
          { key: 'electrique', label: 'Electrique' },
          { key: 'mecanique', label: 'Mecanique' },
          { key: 'capteur', label: 'Capteur' }
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f.key
                ? 'bg-medical-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredScenarios.map(scenario => {
          const Icon = categoryIcons[scenario.category] || AlertTriangle

          return (
            <div key={scenario.id} className="card card-hover flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  scenario.difficulty === 'facile' ? 'bg-alert-green/10' :
                  scenario.difficulty === 'moyen' ? 'bg-alert-yellow/10' : 'bg-alert-orange/10'
                }`}>
                  <Icon className={`w-6 h-6 ${
                    scenario.difficulty === 'facile' ? 'text-alert-green' :
                    scenario.difficulty === 'moyen' ? 'text-alert-yellow' : 'text-alert-orange'
                  }`} />
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${difficultyColors[scenario.difficulty]}`}>
                  {scenario.difficulty}
                </span>
              </div>

              <h3 className="font-semibold text-slate-900 mb-2">{scenario.name}</h3>
              <p className="text-sm text-slate-600 mb-4 flex-1">{scenario.description}</p>

              <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                <span className="px-2 py-1 bg-slate-100 rounded-md capitalize">
                  {scenario.category}
                </span>
                <span className="px-2 py-1 bg-slate-100 rounded-md">
                  {scenario.faultyComponent}
                </span>
              </div>

              <Link
                to={`/simulator/${scenario.id}`}
                className="w-full btn-primary flex items-center justify-center gap-2 text-sm"
              >
                <PlayCircle className="w-4 h-4" />
                Demarrer le diagnostic
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          )
        })}
      </div>

      {filteredScenarios.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Filter className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Aucun scenario ne correspond a ce filtre.</p>
        </div>
      )}
    </div>
  )
}
