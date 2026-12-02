import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Her isteğe token ekle
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 401 gelirse oturum süresi dolmuş demektir: çıkış yap, login'e gönder.
// AMA giriş/kayıt isteklerinde (/auth/...) 401 "şifre yanlış" demektir.
// O durumda sayfayı yenilemiyoruz ki kullanıcı hata mesajını görebilsin.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthRequest = url.includes('/auth/')

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      localStorage.removeItem('email')
      localStorage.removeItem('doctorId')
      localStorage.removeItem('doctorName')
      localStorage.removeItem('patientId')
      localStorage.removeItem('patientName')

      // Zaten login sayfasındaysak tekrar yönlendirme yapma
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api