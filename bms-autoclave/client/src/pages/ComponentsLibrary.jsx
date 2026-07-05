import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { Database, Search, ChevronRight, Zap, Wrench, Activity, Thermometer, Droplets } from 'lucide-react'

export default function ComponentsLibrary() {
  const [components, setComponents] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchComponents()
  }, [])

  const fetchComponents = async () => {
    try {
      const res = await axios.get('/api/components')
      setComponents(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const categoryIcons = {
    hydraulique: Droplets,
    pneumatique: Activity,
    thermique: Thermometer,
    capteur: Activity,
    electronique: Zap,
    mecanique: Wrench,
    electrique: Zap
  }

  const categoryColors = {
    hydraulique: 'bg-blue-50 text-blue-700 border-blue-200',
    pneumatique: 'bg-purple-50 text-purple-700 border-purple-200',
    thermique: 'bg-orange-50 text-orange-700 border-orange-200',
    capteur: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    electronique: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    mecanique: 'bg-slate-50 text-slate-700 border-slate-200',
    electrique: 'bg-red-50 text-red-700 border-red-200'
  }

  const filtered = components.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
                          c.function.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || c.category === filter
    return matchesSearch && matchesFilter
  })

  const categories = ['all', ...new Set(components.map(c => c.category))]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Bibliotheque de composants</h1>
        <p className="text-slate-600 max-w-2xl mx-auto">
          Etudiez les fiches techniques de chaque composant de l autoclave. Comprendre le fonctionnement 
          de chaque piece est essentiel pour diagnostiquer efficacement.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un composant..."
            className="input-field pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                filter === cat
                  ? 'bg-medical-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'Tous' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(comp => {
          const Icon = categoryIcons[comp.category] || Database
          return (
            <Link
              key={comp.id}
              to={`/components/${comp.id}`}
              className="card card-hover group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  categoryColors[comp.category]?.split(' ')[0] || 'bg-slate-100'
                }`}>
                  <Icon className={`w-5 h-5 ${
                    categoryColors[comp.category]?.split(' ')[1] || 'text-slate-600'
                  }`} />
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize border ${
                  categoryColors[comp.category] || 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  {comp.category}
                </span>
              </div>

              <h3 className="font-semibold text-slate-900 mb-1 group-hover:text-medical-600 transition-colors">
                {comp.name}
              </h3>
              <p className="text-sm text-slate-600 mb-3 line-clamp-2">{comp.function}</p>

              <div className="flex items-center gap-1 text-sm text-medical-600 font-medium">
                Voir la fiche
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Aucun composant ne correspond a votre recherche.</p>
        </div>
      )}
    </div>
  )
}
