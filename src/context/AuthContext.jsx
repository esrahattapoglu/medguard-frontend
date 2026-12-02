import { createContext, useContext, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [role, setRole] = useState(localStorage.getItem('role'))
  const [email, setEmail] = useState(localStorage.getItem('email'))
  const [doctorId, setDoctorId] = useState(localStorage.getItem('doctorId'))
  const [doctorName, setDoctorName] = useState(localStorage.getItem('doctorName'))
  const [patientId, setPatientId] = useState(localStorage.getItem('patientId'))
  const [patientName, setPatientName] = useState(localStorage.getItem('patientName'))

const login = async (data) => {
    localStorage.setItem('token', data.access_token)
    localStorage.setItem('role', data.role)
    localStorage.setItem('email', data.email)
    setToken(data.access_token)
    setRole(data.role)
    setEmail(data.email)

    if (data.role === 'DOCTOR' || data.role === 'ADMIN') {
      try {
        // Token'ı localStorage'a yazdıktan sonra direkt axios ile çağır
        const res = await api.get('/doctors/me')
        const doctor = res.data
        localStorage.setItem('doctorId', doctor.id)
        localStorage.setItem('doctorName', doctor.first_name + ' ' + doctor.last_name)
        setDoctorId(doctor.id)
        setDoctorName(doctor.first_name + ' ' + doctor.last_name)
      } catch (e) {
        console.error('Doctor info fetch failed', e)
      }
    }

    if (data.role === 'PATIENT') {
      try {
        const res = await api.get('/patients/me')
        const patient = res.data
        localStorage.setItem('patientId', patient.id)
        localStorage.setItem('patientName', patient.first_name + ' ' + patient.last_name)
        setPatientId(patient.id)
        setPatientName(patient.first_name + ' ' + patient.last_name)
      } catch (e) {
        console.error('Patient info fetch failed', e)
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('email')
    localStorage.removeItem('doctorId')
    localStorage.removeItem('doctorName')
    localStorage.removeItem('patientId')
    localStorage.removeItem('patientName')
    setToken(null)
    setRole(null)
    setEmail(null)
    setDoctorId(null)
    setDoctorName(null)
    setPatientId(null)
    setPatientName(null)
  }

  const isAuthenticated = !!token

  return (
    <AuthContext.Provider value={{ token, role, email, doctorId, doctorName, patientId, patientName, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}