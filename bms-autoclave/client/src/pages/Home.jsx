import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { 
  PlayCircle, BookOpen, Database, Shield, ArrowRight, 
  Activity, Brain, Target, Zap, CheckCircle, Users, Award
} from 'lucide-react'

export default function Home() {
  const { user } = useAuth()

  const features = [
    {
      icon: Brain,
      title: 'Raisonnement diagnostique',
      description: 'Apprenez a penser comme un technicien biomedical, pas a memoriser des reponses.'
    },
    {
      icon: Activity,
      title: 'Pannes realistes',
      description: '12 scenarios de panne couvrant tous les types de defaillances : electrique, mecanique, capteurs.'
    },
    {
      icon: Target,
      title: 'Controles libres',
      description: 'Choisissez vous-meme les mesures et inspections. Pas de questions a choix multiples.'
    },
    {
      icon: Zap,
      title: 'Moteur intelligent',
      description: 'Le simulateur genere des resultats realistes bases sur la physique de l autoclave.'
    }
  ]

  const stats = [
    { value: '15', label: 'Composants modelises' },
    { value: '12', label: 'Scenarios de panne' },
    { value: '4', label: 'Modules de formation' },
    { value: '∞', label: 'Possibilites de diagnostic' }
  ]

  return (
    <div className="space-y-16">
      <section className="text-center py-12 md:py-20">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-medical-100 text-medical-700 rounded-full text-sm font-medium mb-6">
            <Activity className="w-4 h-4" />
            Simulateur de maintenance biomedicale
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
            Apprenez le depannage des{' '}
            <span className="text-gradient">autoclaves</span>
            {' '}comme un pro
          </h1>
          <p className="text-lg md:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            Un simulateur intelligent qui vous apprend a diagnostiquer les pannes par le raisonnement, 
            pas par la memorisation. Maitrisez le fonctionnement de l autoclave, ses circuits et ses composants.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {user ? (
              <>
                <Link to="/simulator" className="btn-primary text-lg flex items-center justify-center gap-2">
                  <PlayCircle className="w-5 h-5" />
                  Lancer le simulateur
                </Link>
                <Link to="/training" className="btn-secondary text-lg flex items-center justify-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Commencer la formation
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn-primary text-lg flex items-center justify-center gap-2">
                  <ArrowRight className="w-5 h-5" />
                  Commencer gratuitement
                </Link>
                <Link to="/login" className="btn-secondary text-lg flex items-center justify-center gap-2">
                  J ai deja un compte
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="card text-center card-hover">
            <div className="text-3xl md:text-4xl font-bold text-medical-600 mb-1">{stat.value}</div>
            <div className="text-sm text-slate-500">{stat.label}</div>
          </div>
        ))}
      </section>

      <section>
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Pourquoi BMS ?</h2>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Concu par et pour des techniciens biomedicaux, notre simulateur reproduit fidelement 
            les situations reelles de depannage.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <div key={i} className="card card-hover">
              <div className="w-12 h-12 bg-medical-100 rounded-xl flex items-center justify-center mb-4">
                <feature.icon className="w-6 h-6 text-medical-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">{feature.title}</h3>
              <p className="text-slate-600 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-medical-50 rounded-2xl p-8 md:p-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Comment ca marche ?</h2>
          <p className="text-slate-600">Un parcours pedagogique en 4 etapes</p>
        </div>
        <div className="grid md:grid-cols-4 gap-8">
          {[
            { step: '1', title: 'Formation', desc: 'Apprenez le fonctionnement complet de l autoclave', icon: BookOpen },
            { step: '2', title: 'Composants', desc: 'Etudiez les fiches techniques de chaque composant', icon: Database },
            { step: '3', title: 'Simulation', desc: 'Diagnostiquez des pannes reelles par le raisonnement', icon: PlayCircle },
            { step: '4', title: 'Validation', desc: 'Verifiez votre diagnostic et apprenez de vos erreurs', icon: CheckCircle }
          ].map((item, i) => (
            <div key={i} className="relative">
              <div className="card text-center">
                <div className="w-10 h-10 bg-medical-600 text-white rounded-full flex items-center justify-center font-bold text-lg mx-auto mb-4">
                  {item.step}
                </div>
                <item.icon className="w-8 h-8 text-medical-600 mx-auto mb-3" />
                <h3 className="font-semibold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600">{item.desc}</p>
              </div>
              {i < 3 && (
                <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                  <ArrowRight className="w-6 h-6 text-medical-300" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="text-center py-12">
        <h2 className="text-3xl font-bold text-slate-900 mb-4">
          Pret a devenir un expert du depannage ?
        </h2>
        <p className="text-slate-600 mb-8 max-w-xl mx-auto">
          Rejoignez les etudiants et techniciens qui utilisent BMS pour maitriser 
          la maintenance des autoclaves.
        </p>
        {user ? (
          <Link to="/simulator" className="btn-primary text-lg inline-flex items-center gap-2">
            <PlayCircle className="w-5 h-5" />
            Lancer une simulation
          </Link>
        ) : (
          <Link to="/register" className="btn-primary text-lg inline-flex items-center gap-2">
            <Users className="w-5 h-5" />
            Creer un compte gratuit
          </Link>
        )}
      </section>
    </div>
  )
}
