import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

import LandingPage from './pages/LandingPage'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import SetupProfilePage from './pages/SetupProfilePage'
import DashboardPage from './pages/DashboardPage'
import FindTeammatesPage from './pages/FindTeammatesPage'
import StudentProfilePage from './pages/StudentProfilePage'
import BrowseProjectsPage from './pages/BrowseProjectsPage'
import PostProjectPage from './pages/PostProjectPage'
import MyProjectsPage from './pages/MyProjectsPage'
import RequestsPage from './pages/RequestsPage'
import NotificationsPage from './pages/NotificationsPage'
import MyProfilePage from './pages/MyProfilePage'
import FacultyPage from './pages/FacultyPage'
import ProjectChatPage from './pages/ProjectChatPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { borderRadius: '12px', fontSize: '14px', fontFamily: 'Inter, sans-serif' },
            success: { style: { background: '#F0FDF4', color: '#166534', border: '1px solid #BBF7D0' } },
            error: { style: { background: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' } },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/projects" element={<BrowseProjectsPage />} />
          <Route path="/faculty" element={<FacultyPage />} />

          {/* Auth but no profile needed */}
          <Route path="/setup-profile" element={
            <ProtectedRoute><SetupProfilePage /></ProtectedRoute>
          } />

          {/* Protected */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/find-teammates" element={<ProtectedRoute><FindTeammatesPage /></ProtectedRoute>} />
          <Route path="/profile/:id" element={<ProtectedRoute><StudentProfilePage /></ProtectedRoute>} />
          <Route path="/post-project" element={<ProtectedRoute><PostProjectPage /></ProtectedRoute>} />
          <Route path="/my-projects" element={<ProtectedRoute><MyProjectsPage /></ProtectedRoute>} />
          <Route path="/project/:id/chat" element={<ProtectedRoute><ProjectChatPage /></ProtectedRoute>} />
          <Route path="/requests" element={<ProtectedRoute><RequestsPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/my-profile" element={<ProtectedRoute><MyProfilePage /></ProtectedRoute>} />

          {/* 404 */}
          <Route path="*" element={
            <div className="min-h-screen flex items-center justify-center bg-slate-50 text-center p-4">
              <div>
                <div className="text-6xl mb-4">🔍</div>
                <h1 className="text-2xl font-bold text-slate-800 mb-2">Page Not Found</h1>
                <p className="text-slate-500 mb-6">The page you're looking for doesn't exist.</p>
                <a href="/" className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-blue-700">Go Home</a>
              </div>
            </div>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
