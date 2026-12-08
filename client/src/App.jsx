import { Navigate, Route, Routes } from 'react-router-dom';
import {
  AdminRoute,
  ProtectedRoute,
  PublicRoute,
} from './components/RouteGuards.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminQuestionsPage from './pages/admin/AdminQuestionsPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ExamPage from './pages/exam/ExamPage.jsx';
import ResultPage from './pages/exam/ResultPage.jsx';
import HistoryPage from './pages/student/HistoryPage.jsx';
import StudentDashboardPage from './pages/student/StudentDashboardPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/exam/:attemptId" element={<ExamPage />} />

          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<StudentDashboardPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/exam/:attemptId/result" element={<ResultPage />} />
          </Route>
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/questions" element={<AdminQuestionsPage />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  );
}
