import React, { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import axios from "axios"
import { 
  ArrowLeft, Play, Pause, RotateCcw, Thermometer, Gauge, 
  Zap, Activity, Eye, Wrench, CheckCircle, XCircle, 
  ChevronRight, Lightbulb, AlertTriangle, Clock,
  Search, TestTube, BarChart3, Volume2, Droplets
} from "lucide-react"

export default function ScenarioDetail() {
  const { scenarioId } = useParams()
  const navigate = useNavigate()
  const [scenario, setScenario] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [gameState, setGameState] = useState("intro")
  const [currentPhase, setCurrentPhase] = useState(0)
  const [selectedAction, setSelectedAction] = useState(null)
  const [actionResults, setActionResults] = useState([])
  const [hypothesis, setHypothesis] = useState("")
  const [diagnosisResult, setDiagnosisResult] = useState(null)
  const [showWhy, setShowWhy] = useState(false)
  const [loading, setLoading] = useState(true)

  const phases = [
    { name: "Remplissage", icon: Droplets, desc: "Introduction de l'eau dans la chambre" },
    { name: "Prechauffage", icon: Thermometer, desc: "Montee en temperature initiale" },
    { name: "Vide", icon: Gauge, desc: "Evacuation de l'air par la pompe" },
    { name: "Injection vapeur", icon: Activity, desc: "Introduction de vapeur dans la chambre" },
    { name: "Montee pression", icon: Gauge, desc: "Augmentation progressive de la pression" },
    { name: "Sterilisation", icon: Thermometer, desc: "Maintien temperature/pression" },
    { name: "Evacuation", icon: Droplets, desc: "Evacuation de la vapeur" },
    { name: "Sechage", icon: Activity, desc: "Sechage sous vide" },
    { name: "Fin", icon: CheckCircle, desc: "Cycle termine" }
  ]

  const availableActions = [
    { id: "measure_temp", label: "Mesurer temperature", icon: Thermometer, category: "measure" },
    { id: "measure_pressure", label: "Mesurer pression", icon: Gauge, category: "measure" },
    { id: "measure_voltage", label: "Mesurer tension", icon: Zap, category: "measure" },
    { id: "measure_resistance", label: "Mesurer resistance", icon: Activity, category: "measure" },
    { id: "inspect_leaks", label: "Inspecter fuites", icon: Eye, category: "inspect" },
    { id: "inspect_joints", label: "Inspecter joints", icon: Eye, category: "inspect" },
    { id: "inspect_cables", label: "Inspecter cablage", icon: Eye, category: "inspect" },
    { id: "test_electrovanne", label: "Test electrovanne", icon: TestTube, category: "test" },
    { id: "test_pompe", label: "Test pompe a vide", icon: TestTube, category: "test" },
    { id: "test_resistance", label: "Test resistance", icon: TestTube, category: "test" },
    { id: "test_pt100", label: "Test PT100", icon: TestTube, category: "test" },
    { id: "test_pressostat", label: "Test pressostat", icon: TestTube, category: "test" },
    { id: "leak_test", label: "Leak Test", icon: Search, category: "test" },
    { id: "vacuum_test", label: "Vacuum Test", icon: Search, category: "test" },
    { id: "listen_noise", label: "Ecouter bruits", icon: Volume2, category: "inspect" },
  ]

  useEffect(() => {
    fetchScenario()
  }, [scenarioId])

  const fetchScenario = async () => {
    try {
      const res = await axios.get(`/api/scenarios/${scenarioId}`)
      setScenario(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const startSession = async () => {
    try {
      const res = await axios.post(`/api/scenarios/${scenarioId}/start`)
      setSessionId(res.data.sessionId)
      setGameState("playing")
      setCurrentPhase(0)
      setActionResults([])
      setHypothesis("")
      setDiagnosisResult(null)
    } catch (err) {
      console.error(err)
    }
  }

  const performAction = (actionId) => {
    setSelectedAction(actionId)
    const result = generateActionResult(actionId, scenario)

    setActionResults(prev => [...prev, {
      id: Date.now(),
      action: availableActions.find(a => a.id === actionId),
      result,
      timestamp: new Date().toLocaleTimeString()
    }])

    setShowWhy(true)
  }

  const generateActionResult = (actionId, scenario) => {
    const measurements = scenario?.symptoms?.measurements || {}

    const actionMap = {
      "measure_temp": () => {
        const pt100 = measurements["pt100_chambre"]
        if (pt100) return `Temperature chambre : ${pt100.temperature} | Sonde : ${pt100.status}`
        return "Temperature chambre : 20C (ambiante) - Pas de chauffe detectee"
      },
      "measure_pressure": () => {
        const press = measurements["pressostat_pression"]
        if (press) return `Pression : ${press.pressure || press.reading || press.signal} | Capteur : ${press.status || "OK"}`
        return "Pression : 0 bar (atmospherique)"
      },
      "measure_voltage": () => {
        const ev = measurements["electrovanne_eau"] || measurements["electrovanne_vapeur"]
        if (ev) return `Tension electrovanne : ${ev.voltage}`
        const contact = measurements["contacteur"]
        if (contact) return `Tension bobine contacteur : ${contact.coil_voltage}`
        return "Tension mesuree : 24V DC sur les commandes"
      },
      "measure_resistance": () => {
        const res = measurements["resistance_chaudiere"]
        if (res) return `Resistance chauffante : ${res.resistance}`
        const ev = measurements["electrovanne_eau"]
        if (ev) return `Resistance bobine EV : ${ev.resistance}`
        return "Resistances normales sur les bobines"
      },
      "inspect_leaks": () => {
        const soupape = measurements["soupape_securite"]
        if (soupape?.status?.includes("Fuite")) return "Fuite detectee a la soupape de securite ! Vapeur visible."
        return "Aucune fuite visible sur le circuit"
      },
      "inspect_joints": () => "Joints en bon etat visuel, pas de deformation apparente",
      "inspect_cables": () => "Cablage apparent correct, pas de coupure visible",
      "test_electrovanne": () => {
        const ev = measurements["electrovanne_eau"] || measurements["electrovanne_vapeur"]
        if (ev) return `Test EV : ${ev.voltage} | Bobine : ${ev.resistance} | Etat : ${ev.status || "OK"}`
        return "Test EV : Commande 24V presente, claquement audible"
      },
      "test_pompe": () => {
        const pompe = measurements["pompe_vide"]
        if (pompe) return `Pompe a vide : ${pompe.vacuum} | Courant : ${pompe.current} | Temp : ${pompe.temp} | Bruit : ${pompe.noise}`
        return "Pompe a vide : Fonctionnement normal, vide atteint -0.85 bar"
      },
      "test_resistance": () => {
        const res = measurements["resistance_chaudiere"]
        if (res) return `Resistance : ${res.resistance} | Tension : ${res.voltage} | Courant : ${res.current} | Etat : ${res.status}`
        return "Resistance : Valeur normale, isolation OK"
      },
      "test_pt100": () => {
        const pt100 = measurements["pt100_chambre"]
        if (pt100) return `PT100 : ${pt100.resistance} (equiv. ~${pt100.displayed || pt100.temperature}) | Reelle : ${pt100.actual_temp || "N/A"} | Etat : ${pt100.status}`
        return "PT100 : Resistance normale, linearite OK"
      },
      "test_pressostat": () => {
        const press = measurements["pressostat_pression"]
        if (press) return `Pressostat : Signal ${press.signal || press.reading} | Pression reelle : ${press.actual_pressure || "N/A"} | Etat : ${press.status}`
        return "Pressostat : Signal 4-20mA lineaire, calibration OK"
      },
      "leak_test": () => {
        if (scenario.faultyComponent === "soupape_securite") return "Leak Test : Fuite detectee ! Perte de pression rapide."
        if (scenario.faultyComponent === "pompe_vide") return "Leak Test : Evacuation lente, fuite probable cote pompe"
        return "Leak Test : Etancheite OK, pas de fuite detectee"
      },
      "vacuum_test": () => {
        const pompe = measurements["pompe_vide"]
        if (pompe) return `Vacuum Test : ${pompe.vacuum} atteint (attendu : -0.8 bar) | ${pompe.status || "Anomalie"}`
        return "Vacuum Test : Vide correctement atteint"
      },
      "listen_noise": () => {
        const pompe = measurements["pompe_vide"]
        if (pompe?.noise === "Anormal") return "Bruit anormal detecte : grincement metallique cote pompe a vide"
        if (scenario.faultyComponent === "contacteur") return "Pas de clic du contacteur lors de la demande de chauffe"
        return "Bruits normaux : clic contacteur, pompe reguliere"
      }
    }

    const generator = actionMap[actionId]
    return generator ? generator() : "Resultat du controle : Valeurs dans les normes"
  }

  const submitDiagnosis = async () => {
    if (!hypothesis) return

    try {
      const res = await axios.post(`/api/sessions/${sessionId}/diagnose`, {
        componentId: hypothesis,
        repairAction: "replace"
      })
      setDiagnosisResult(res.data)
      setGameState("result")
    } catch (err) {
      console.error(err)
    }
  }

  const resetScenario = () => {
    setGameState("intro")
    setCurrentPhase(0)
    setActionResults([])
    setHypothesis("")
    setDiagnosisResult(null)
    setShowWhy(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-600"></div>
      </div>
    )
  }

  if (!scenario) return null

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate("/simulator")}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">{scenario.name}</h1>
          <p className="text-sm text-slate-500">{scenario.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            scenario.difficulty === "facile" ? "bg-alert-green/10 text-alert-green" :
            scenario.difficulty === "moyen" ? "bg-alert-yellow/10 text-alert-yellow" :
            "bg-alert-orange/10 text-alert-orange"
          }`}>
            {scenario.difficulty}
          </span>
        </div>
      </div>

      {gameState === "intro" && (
        <div className="card text-center py-12">
          <div className="w-20 h-20 bg-medical-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Play className="w-10 h-10 text-medical-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Pret a diagnostiquer ?</h2>
          <p className="text-slate-600 max-w-xl mx-auto mb-8">
            Vous allez recevoir les symptomes initiaux d'une panne reelle. A vous de choisir les controles 
            a effectuer pour identifier le composant defectueux.
          </p>

          <div className="grid md:grid-cols-3 gap-4 max-w-2xl mx-auto mb-8 text-left">
            <div className="bg-slate-50 rounded-lg p-4">
              <Search className="w-5 h-5 text-medical-600 mb-2" />
              <p className="text-sm font-medium text-slate-700">Observez</p>
              <p className="text-xs text-slate-500">Analysez les symptomes initiaux</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4">
              <Lightbulb className="w-5 h-5 text-medical-600 mb-2" />
              <p className="text-sm font-medium text-slate-700">Hypothetisez</p>
              <p className="text-xs text-slate-500">Formulez des hypotheses de panne</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4">
              <CheckCircle className="w-5 h-5 text-medical-600 mb-2" />
              <p className="text-sm font-medium text-slate-700">Validez</p>
              <p className="text-xs text-slate-500">Confirmez avec des controles cibles</p>
            </div>
          </div>

          <button onClick={startSession} className="btn-primary text-lg inline-flex items-center gap-2">
            <Play className="w-5 h-5" />
            Demarrer le diagnostic
          </button>
        </div>
      )}

      {gameState === "playing" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="card">
              <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-medical-600" />
                Phase du cycle
              </h3>
              <div className="space-y-2">
                {phases.map((phase, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                      i === currentPhase ? "phase-active" :
                      i < currentPhase ? "bg-medical-50 text-medical-700" : "phase-inactive"
                    }`}
                  >
                    <phase.icon className="w-4 h-4" />
                    <span className="font-medium">{phase.name}</span>
                    {i === currentPhase && (
                      <span className="ml-auto text-xs animate-pulse">En cours</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="card border-l-4 border-l-alert-orange">
              <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-alert-orange" />
                Symptomes observes
              </h3>
              <ul className="space-y-2">
                {scenario.symptoms?.initial?.map((symptom, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="w-1.5 h-1.5 bg-alert-orange rounded-full mt-1.5 flex-shrink-0" />
                    {symptom}
                  </li>
                ))}
              </ul>
            </div>

            {actionResults.length > 0 && (
              <div className="card">
                <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-medical-600" />
                  Historique des controles ({actionResults.length})
                </h3>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {actionResults.map((action) => (
                    <div key={action.id} className="bg-slate-50 rounded-lg p-3 text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <action.action.icon className="w-4 h-4 text-medical-600" />
                        <span className="font-medium text-slate-700">{action.action.label}</span>
                        <span className="text-xs text-slate-400 ml-auto">{action.timestamp}</span>
                      </div>
                      <p className="text-slate-600">{action.result}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="card">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-medical-600" />
                Schema de l'autoclave
              </h3>
              <div className="bg-slate-900 rounded-xl p-6 overflow-x-auto">
                <svg viewBox="0 0 800 400" className="w-full max-w-3xl mx-auto">
                  <rect x="250" y="100" width="300" height="200" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="2"/>
                  <text x="400" y="210" textAnchor="middle" fill="#94a3b8" fontSize="14" fontFamily="monospace">CHAMBRE</text>

                  <rect x="50" y="150" width="80" height="40" rx="5" fill="#1e293b" stroke="#22c55e" strokeWidth="2"/>
                  <text x="90" y="175" textAnchor="middle" fill="#22c55e" fontSize="10">EV Eau</text>
                  <line x1="130" y1="170" x2="250" y2="170" stroke="#22c55e" strokeWidth="2" strokeDasharray="5,5"/>

                  <rect x="50" y="220" width="80" height="40" rx="5" fill="#1e293b" stroke="#f97316" strokeWidth="2"/>
                  <text x="90" y="245" textAnchor="middle" fill="#f97316" fontSize="10">EV Vapeur</text>
                  <line x1="130" y1="240" x2="250" y2="240" stroke="#f97316" strokeWidth="2" strokeDasharray="5,5"/>

                  <rect x="50" y="280" width="100" height="60" rx="5" fill="#1e293b" stroke="#ef4444" strokeWidth="2"/>
                  <text x="100" y="315" textAnchor="middle" fill="#ef4444" fontSize="10">Chaudiere</text>
                  <line x1="150" y1="280" x2="150" y2="240" stroke="#f97316" strokeWidth="2"/>

                  <rect x="600" y="150" width="100" height="60" rx="5" fill="#1e293b" stroke="#a855f7" strokeWidth="2"/>
                  <text x="650" y="185" textAnchor="middle" fill="#a855f7" fontSize="10">Pompe Vide</text>
                  <line x1="550" y1="180" x2="600" y2="180" stroke="#a855f7" strokeWidth="2" strokeDasharray="5,5"/>

                  <rect x="600" y="250" width="100" height="50" rx="5" fill="#1e293b" stroke="#06b6d4" strokeWidth="2"/>
                  <text x="650" y="280" textAnchor="middle" fill="#06b6d4" fontSize="10">Condenseur</text>
                  <line x1="550" y1="270" x2="600" y2="270" stroke="#06b6d4" strokeWidth="2"/>

                  <circle cx="350" cy="100" r="15" fill="#1e293b" stroke="#eab308" strokeWidth="2"/>
                  <text x="350" y="105" textAnchor="middle" fill="#eab308" fontSize="8">PT100</text>

                  <circle cx="450" cy="100" r="15" fill="#1e293b" stroke="#eab308" strokeWidth="2"/>
                  <text x="450" y="105" textAnchor="middle" fill="#eab308" fontSize="8">Press.</text>

                  <rect x="380" y="70" width="40" height="25" rx="3" fill="#1e293b" stroke="#ef4444" strokeWidth="2"/>
                  <text x="400" y="87" textAnchor="middle" fill="#ef4444" fontSize="8">Soupape</text>

                  <rect x="280" y="300" width="60" height="30" rx="3" fill="#1e293b" stroke="#22c55e" strokeWidth="2"/>
                  <text x="310" y="320" textAnchor="middle" fill="#22c55e" fontSize="8">Verrou</text>

                  <rect x="350" y="320" width="100" height="40" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="2"/>
                  <text x="400" y="345" textAnchor="middle" fill="#38bdf8" fontSize="10">Carte Cmd</text>

                  <circle cx="320" cy="150" r="12" fill="#1e293b" stroke="#22c55e" strokeWidth="2"/>
                  <text x="320" y="154" textAnchor="middle" fill="#22c55e" fontSize="7">Niveau</text>

                  <text x="400" y="385" textAnchor="middle" fill="#64748b" fontSize="10">
                    Schema simplifie - Les couleurs indiquent les circuits
                  </text>
                </svg>
              </div>
            </div>

            <div className="card">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-medical-600" />
                Controles disponibles
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {availableActions.map(action => (
                  <button
                    key={action.id}
                    onClick={() => performAction(action.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      selectedAction === action.id
                        ? "bg-medical-600 text-white"
                        : "bg-slate-50 text-slate-700 hover:bg-medical-50 hover:text-medical-700 border border-slate-200"
                    }`}
                  >
                    <action.icon className="w-4 h-4" />
                    {action.label}
                  </button>
                ))}
              </div>
            </div>

            {showWhy && actionResults.length > 0 && (
              <div className="card bg-medical-50 border-medical-200">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-5 h-5 text-medical-600" />
                  <h3 className="font-semibold text-medical-800">Mode "Pourquoi ?"</h3>
                </div>
                <div className="space-y-2 text-sm text-medical-700">
                  <p><strong>Pourquoi ce controle ?</strong> Il permet de verifier l'etat du composant suspecte.</p>
                  <p><strong>Comment interpreter ?</strong> Comparez les valeurs mesurees aux valeurs normales du composant.</p>
                  <p><strong>Hypotheses :</strong> Si la valeur est anormale, le composant est probablement defectueux.</p>
                  <p><strong>Prochain controle suggere :</strong> Verifiez un composant en amont ou en aval pour confirmer.</p>
                </div>
                <button 
                  onClick={() => setShowWhy(false)}
                  className="mt-3 text-xs text-medical-600 hover:underline"
                >
                  Masquer l'explication
                </button>
              </div>
            )}

            <div className="card border-2 border-medical-200">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Search className="w-4 h-4 text-medical-600" />
                Votre diagnostic
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Quel composant est defectueux selon vous ?
                  </label>
                  <select
                    value={hypothesis}
                    onChange={(e) => setHypothesis(e.target.value)}
                    className="input-field"
                  >
                    <option value="">-- Selectionnez un composant --</option>
                    <option value="electrovanne_eau">Electrovanne d'eau</option>
                    <option value="electrovanne_vapeur">Electrovanne de vapeur</option>
                    <option value="pompe_vide">Pompe a vide</option>
                    <option value="pompe_eau">Pompe de circulation</option>
                    <option value="resistance_chaudiere">Resistance chauffante</option>
                    <option value="pt100_chambre">Sonde PT100</option>
                    <option value="pressostat_pression">Pressostat</option>
                    <option value="carte_commande">Carte de commande</option>
                    <option value="soupape_securite">Soupape de securite</option>
                    <option value="verrou_porte">Verrouillage de porte</option>
                    <option value="condenseur">Condenseur</option>
                    <option value="contacteur">Contacteur de puissance</option>
                    <option value="fusible">Fusible</option>
                    <option value="capteur_niveau">Capteur de niveau</option>
                    <option value="thermostat">Thermostat</option>
                  </select>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={submitDiagnosis}
                    disabled={!hypothesis}
                    className="flex-1 btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Valider le diagnostic
                  </button>
                  <button
                    onClick={resetScenario}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Recommencer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {gameState === "result" && diagnosisResult && (
        <div className="max-w-2xl mx-auto">
          <div className={`card text-center py-12 ${diagnosisResult.correct ? "border-2 border-alert-green" : "border-2 border-alert-red"}`}>
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
              diagnosisResult.correct ? "bg-alert-green/10" : "bg-alert-red/10"
            }`}>
              {diagnosisResult.correct ? (
                <CheckCircle className="w-10 h-10 text-alert-green" />
              ) : (
                <XCircle className="w-10 h-10 text-alert-red" />
              )}
            </div>

            <h2 className={`text-3xl font-bold mb-4 ${diagnosisResult.correct ? "text-alert-green" : "text-alert-red"}`}>
              {diagnosisResult.correct ? "Diagnostic correct !" : "Diagnostic incorrect"}
            </h2>

            <div className="space-y-4 max-w-lg mx-auto text-left">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-1">Votre diagnostic</p>
                <p className="font-semibold text-slate-900 capitalize">{hypothesis.replace(/_/g, " ")}</p>
              </div>

              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-1">Composant reellement defectueux</p>
                <p className="font-semibold text-slate-900 capitalize">
                  {diagnosisResult.actualFaultyComponent?.replace(/_/g, " ")}
                </p>
              </div>

              <div className="bg-medical-50 rounded-lg p-4">
                <p className="text-sm text-medical-700 mb-1">Reparation recommandee</p>
                <p className="font-medium text-medical-900">{diagnosisResult.repair}</p>
              </div>

              {!diagnosisResult.correct && diagnosisResult.diagnosticPath && (
                <div className="bg-alert-orange/5 rounded-lg p-4 border border-alert-orange/20">
                  <p className="text-sm font-medium text-alert-orange mb-2">Cheminement logique attendu :</p>
                  <div className="space-y-2">
                    {diagnosisResult.diagnosticPath.map((step, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm">
                        <span className="w-5 h-5 bg-alert-orange/20 text-alert-orange rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {step.step}
                        </span>
                        <div>
                          <p className="text-slate-700"><strong>{step.action}</strong></p>
                          <p className="text-slate-500 text-xs">{step.interpretation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 justify-center mt-8">
              <button onClick={resetScenario} className="btn-primary flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Nouveau diagnostic
              </button>
              <button onClick={() => navigate("/simulator")} className="btn-secondary flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Autres scenarios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
