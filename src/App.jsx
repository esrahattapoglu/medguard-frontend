import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'

// Auth pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

// Doctor pages
import DoctorDashboard from './pages/doctor/Dashboard'
import MyPatients from './pages/doctor/MyPatients'
import NewPrescription from './pages/doctor/NewPrescription'
import DoctorPrescriptions from './pages/doctor/Prescriptions'

// Patient pages
import PatientDashboard from './pages/patient/Dashboard'
import PatientPrescriptions from './pages/patient/Prescriptions'

// Admin pages
import AdminDashboard from './pages/admin/Dashboard'

function App() {
  const { isAuthenticated, role } = useAuth()

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Role based redirect */}
      <Route path="/" element={
        isAuthenticated
          ? role === 'DOCTOR' ? <Navigate to="/doctor/dashboard" />
          : role === 'PATIENT' ? <Navigate to="/patient/dashboard" />
          : role === 'ADMIN' ? <Navigate to="/admin/dashboard" />
          : <Navigate to="/login" />
          : <Navigate to="/login" />
      } />

      {/* Doctor routes */}
      <Route path="/doctor/dashboard" element={
        <ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}>
          <DoctorDashboard />
        </ProtectedRoute>
      } />
      <Route path="/doctor/patients" element={
        <ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}>
          <MyPatients />
        </ProtectedRoute>
      } />
      <Route path="/doctor/prescriptions/new" element={
        <ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}>
          <NewPrescription />
        </ProtectedRoute>
      } />
      <Route path="/doctor/prescriptions" element={
        <ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}>
          <DoctorPrescriptions />
        </ProtectedRoute>
      } />

      {/* Patient routes */}
      <Route path="/patient/dashboard" element={
        <ProtectedRoute allowedRoles={['PATIENT']}>
          <PatientDashboard />
        </ProtectedRoute>
      } />
      <Route path="/patient/prescriptions" element={
        <ProtectedRoute allowedRoles={['PATIENT']}>
          <PatientPrescriptions />
        </ProtectedRoute>
      } />

      {/* Admin routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />

      {/* 404 */}
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  )
}

export default App