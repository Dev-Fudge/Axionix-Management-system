import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LoadingState } from '../components/common/Common'
export default function ProtectedRoute(){const {session,loading}=useAuth();if(loading)return <main className="min-h-screen bg-slate-100"><LoadingState message="Checking your session…"/></main>;if(!session)return <Navigate to="/login" replace/>;return <Outlet/>}
