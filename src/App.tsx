import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import Dashboard from "./pages/Dashboard";
import ModulePage from "./pages/ModulePage";
import UsersPage from "./pages/Users";
import Moderation from "./pages/Moderation";
import WorldModeration from "./pages/WorldModeration";
import Content from "./pages/Content";
import Analytics from "./pages/Analytics";
import Notifications from "./pages/Notifications";
import SystemHealth from "./pages/SystemHealth";
import Settings from "./pages/Settings";
import Login from "./pages/auth/Login";

function DashboardLayout() {
  const { admin, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#09090f] text-white">
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="min-w-0 flex-1">
          <Topbar
            displayName={admin?.displayName || admin?.email || "Administrator"}
            onLogout={() => void logout()}
          />
          <div className="min-h-[calc(100vh-76px)] bg-[radial-gradient(ellipse_at_top_right,rgba(190,24,93,0.045),transparent_38%)]">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/system-health" element={<SystemHealth />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/moderation" element={<Moderation />} />
              <Route path="/lovy-world" element={<WorldModeration />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/content" element={<Content />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="*" element={<ModulePage />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/*" element={<DashboardLayout />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;