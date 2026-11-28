import { Navigate, Route, Routes } from 'react-router-dom'
import HomeRoute from '@/layout/Home'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import ReportsPage from '@/features/reports/pages/ReportsPage'
import StudentsPage from '@/features/academic/features/students/pages/StudentsPage'
import EnrollmentsPage from '@/features/academic/features/enrollments/pages/EnrollmentsPage'
import SocioeconomicFormPage from '@/features/psychopedagogic/features/socioeconomic/pages/SocioeconomicFormPage'
import SocioeconomicListPage from '@/features/psychopedagogic/features/socioeconomic/pages/SocioeconomicListPage'
import PeriodsPage from '@/features/academic/features/periods/pages/PeriodsPage'
import TermsPage from '@/pages/TermsPage'
import SurveysPage from '@/pages/SurveysPage'
import SchedulePage from '@/pages/SchedulePage'
import ProfilePage from '@/pages/ProfilePage'
import UsersPage from '@/pages/UsersPage'
import RolesPage from '@/pages/RolesPage'
import AjustesPage from '@/pages/AjustesPage'

/**
 * EduSense routes: `/login` is the public home; the rest are protected by
 * session and use the shell with the lateral sidebar. Pages are thin: they
 * only assemble the module views.
 *
 * @author Fanny Mayorga | @date 20-09-2026
 */
function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<HomeRoute />}>
        <Route index element={<DashboardPage />} />
        <Route path="/students" element={<StudentsPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/periods" element={<PeriodsPage />} />
        <Route path="/enrollments" element={<EnrollmentsPage />} />
        <Route path="/socioeconomic" element={<SocioeconomicListPage />} />
        <Route path="/socioeconomic/:formId" element={<SocioeconomicFormPage />} />
        <Route path="/surveys" element={<SurveysPage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings/users" element={<UsersPage />} />
        <Route path="/settings/roles" element={<RolesPage />} />
        <Route path="/settings/ajustes" element={<AjustesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App