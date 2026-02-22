import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import NetworkPage from './pages/NetworkPage';
import DashboardPage from './pages/DashboardPage';
import FirewallPage from './pages/FirewallPage';
import NodesPage from './pages/NodesPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import { SimulationProvider } from './context/SimulationContext';
import { ThemeProvider } from './context/ThemeContext';
import ParticleBackground from './components/ParticleBackground';

export default function App() {
  return (
    <ThemeProvider>
      <SimulationProvider>
        <BrowserRouter>
          <div className="relative min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] selection:bg-indigo-500/30 font-sans overflow-x-hidden transition-colors duration-300">
            <ParticleBackground />
            {/* Navbar */}
            <Navbar />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/network" element={<NetworkPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/firewall" element={<FirewallPage />} />
              <Route path="/infrastructure" element={<NodesPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </div>
        </BrowserRouter>
      </SimulationProvider>
    </ThemeProvider>
  );
}
