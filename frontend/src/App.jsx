import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import MainLayout from './layouts/MainLayout';
import BudgetPlannerPage from './pages/BudgetPlannerPage';
import CharacterGeneratorPage from './pages/CharacterGeneratorPage';
import CharacterManagementPage from './pages/CharacterManagementPage';
import DashboardPage from './pages/DashboardPage';
import EmotionDetectorPage from './pages/EmotionDetectorPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import NewProjectPage from './pages/NewProjectPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import ProductionPlannerPage from './pages/ProductionPlannerPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import ProjectSettingsPage from './pages/ProjectSettingsPage';
import RegisterPage from './pages/RegisterPage';
import SceneBreakdownPage from './pages/SceneBreakdownPage';
import ScreenplayEditorPage from './pages/ScreenplayEditorPage';
import ScreenplayGeneratorPage from './pages/ScreenplayGeneratorPage';
import ShootingSchedulePage from './pages/ShootingSchedulePage';
import StoryAssistantPage from './pages/StoryAssistantPage';
import StoryGeneratorPage from './pages/StoryGeneratorPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ProjectProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/landing" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Studio Workspace Routes (Protected) */}
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/profile" element={<ProfileSettingsPage />} />
                <Route path="/projects/new" element={<NewProjectPage />} />
                <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
                <Route path="/projects/:projectId/story" element={<StoryGeneratorPage />} />
                <Route path="/projects/:projectId/characters" element={<CharacterManagementPage />} />
                <Route
                  path="/projects/:projectId/characters/generate"
                  element={<CharacterGeneratorPage />}
                />
                <Route path="/projects/:projectId/screenplay" element={<ScreenplayEditorPage />} />
                <Route
                  path="/projects/:projectId/screenplay/generate"
                  element={<ScreenplayGeneratorPage />}
                />
                <Route path="/projects/:projectId/scenes" element={<SceneBreakdownPage />} />
                <Route path="/projects/:projectId/emotions" element={<EmotionDetectorPage />} />
                <Route path="/projects/:projectId/assistant" element={<StoryAssistantPage />} />
                <Route path="/projects/:projectId/production" element={<ProductionPlannerPage />} />
                <Route path="/projects/:projectId/schedule" element={<ShootingSchedulePage />} />
                <Route path="/projects/:projectId/budget" element={<BudgetPlannerPage />} />
                <Route path="/projects/:projectId/settings" element={<ProjectSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ProjectProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
