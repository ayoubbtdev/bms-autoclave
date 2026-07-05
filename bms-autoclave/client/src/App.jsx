import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/common/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Training from './pages/Training'
import TrainingModule from './pages/TrainingModule'
import Simulator from './pages/Simulator'
import ScenarioDetail from './pages/ScenarioDetail'
import ComponentsLibrary from './pages/ComponentsLibrary'
import ComponentDetail from './pages/ComponentDetail'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import ProtectedRoute from './components/common/ProtectedRoute'
import AdminRoute from './components/common/AdminRoute'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />

          {/* Routes protégées */}
          <Route path="training" element={<ProtectedRoute><Training /></ProtectedRoute>} />
          <Route path="training/:moduleId" element={<ProtectedRoute><TrainingModule /></ProtectedRoute>} />
          <Route path="simulator" element={<ProtectedRoute><Simulator /></ProtectedRoute>} />
          <Route path="simulator/:scenarioId" element={<ProtectedRoute><ScenarioDetail /></ProtectedRoute>} />
          <Route path="components" element={<ProtectedRoute><ComponentsLibrary /></ProtectedRoute>} />
          <Route path="components/:componentId" element={<ProtectedRoute><ComponentDetail /></ProtectedRoute>} />
          <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

          {/* Routes admin */}
          <Route path="admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
