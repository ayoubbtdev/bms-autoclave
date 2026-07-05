import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { 
  ArrowLeft, Zap, Wrench, Activity, Thermometer, Droplets,
  MapPin, Settings, AlertTriangle, CheckCircle, BookOpen,
  Gauge, CircuitBoard, Shield
} from 'lucide-react'

export default function ComponentDetail() {
  const { componentId } = useParams()
  const navigate = useNavigate()
  const [component, setComponent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('general')

  useEffect(() => {
    fetchComponent()
  }, [componentId])

  const fetchComponent = async () => {
    try {
      const res = await axios.get(`/api/components/${componentId}`)
      setComponent(res.data)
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
    capteur: Gauge,
    electronique: CircuitBoard,
    mecanique: Wrench,
    electrique: Zap
  }

  const tabs = [
    { id: 'general', label: 'General', icon: BookOpen },
    { id: 'values', label: 'Valeurs', icon: Gauge },
    { id: 'symptoms', label: 'Pannes', icon: AlertTriangle },
    { id: 'controls', label: 'Controles', icon: Settings },
    { id: 'repairs', label: 'Reparations', icon: Wrench },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600"></div>
      </div>
    )
  }

  if (!component) return null

  const Icon = categoryIcons[component.category] || Settings

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/components')}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-medical-100 rounded-xl flex items-center justify-center">
              <Icon className="w-6 h-6 text-medical-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{component.name}</h1>
              <span className="text-sm text-slate-500 capitalize">{component.category}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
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

      <div className="card">
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-medical-600" />
                Fonction
              </h3>
              <p className="text-slate-700">{component.function}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                <Zap className="w-4 h-4 text-medical-600" />
                Principe de fonctionnement
              </h3>
              <p className="text-slate-700">{component.principle}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-medical-600" />
                Emplacement
              </h3>
              <p className="text-slate-700">{component.location}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                <CircuitBoard className="w-4 h-4 text-medical-600" />
                Interactions avec les autres composants
              </h3>
              <div className="flex flex-wrap gap-2">
                {component.interactions?.map((interaction, i) => (
                  <span key={i} className="px-3 py-1 bg-medical-50 text-medical-700 rounded-full text-sm">
                    {interaction}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'values' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-medical-600" />
              Valeurs normales
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {component.normalValues && Object.entries(component.normalValues).map(([key, value]) => (
                <div key={key} className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">{key.replace(/_/g, ' ')}</p>
                  <p className="text-lg font-mono font-semibold text-slate-900">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'symptoms' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-alert-orange" />
              Symptomes de panne
            </h3>
            <div className="space-y-3">
              {component.symptoms?.map((symptom, i) => (
                <div key={i} className="flex items-start gap-3 bg-red-50 rounded-lg p-4">
                  <AlertTriangle className="w-5 h-5 text-alert-red flex-shrink-0 mt-0.5" />
                  <span className="text-slate-700">{symptom}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'controls' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-medical-600" />
              Methodes de controle
            </h3>
            <div className="space-y-3">
              {component.controls?.map((control, i) => (
                <div key={i} className="flex items-start gap-3 bg-medical-50 rounded-lg p-4">
                  <CheckCircle className="w-5 h-5 text-medical-600 flex-shrink-0 mt-0.5" />
                  <span className="text-slate-700">{control}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'repairs' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-medical-600" />
                Reparations possibles
              </h3>
              <div className="space-y-3">
                {component.repairs?.map((repair, i) => (
                  <div key={i} className="flex items-start gap-3 bg-slate-50 rounded-lg p-4">
                    <Wrench className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-700">{repair}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <h3 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Maintenance preventive
              </h3>
              <p className="text-green-700">{component.preventive}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
