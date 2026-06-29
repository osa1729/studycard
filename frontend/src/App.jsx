import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import ChildHome from './pages/ChildHome'
import RecordInput from './pages/RecordInput'
import Pairing from './pages/Pairing'
import ParentHome from './pages/ParentHome'

function RequireAuth({ children, role }) {
  const token = localStorage.getItem('token')
  const userRole = localStorage.getItem('role')
  if (!token) return <Navigate to="/login" replace />
  if (role && userRole !== role) return <Navigate to="/" replace />
  return children
}

function Root() {
  const role = localStorage.getItem('role')
  if (role === 'child') return <Navigate to="/child" replace />
  if (role === 'parent') return <Navigate to="/parent" replace />
  return <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Root />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/child" element={<RequireAuth role="child"><ChildHome /></RequireAuth>} />
        <Route path="/child/record" element={<RequireAuth role="child"><RecordInput /></RequireAuth>} />
        <Route path="/child/pairing" element={<RequireAuth role="child"><Pairing /></RequireAuth>} />
        <Route path="/parent" element={<RequireAuth role="parent"><ParentHome /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  )
}
