import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Nav from './components/layout/Nav';
import OnboardingModal from './components/layout/OnboardingModal';
import ReferencePage from './pages/ReferencePage';
import SandboxPage from './pages/SandboxPage';
import EarTrainerPage from './pages/EarTrainerPage';
import { AudioEngineProvider } from './context/AudioEngineContext';

const ONBOARDING_KEY = 'freqlearn_onboarded';

export default function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem(ONBOARDING_KEY);
    // #region agent log
    fetch('http://127.0.0.1:7383/ingest/0e1f46b5-d813-4318-8e92-693569d1e867',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e5ed60'},body:JSON.stringify({sessionId:'e5ed60',hypothesisId:'H-F',location:'App.jsx:onboarding-check',message:'onboarding localStorage check',data:{key:ONBOARDING_KEY,value:seen,willShow:!seen},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (!seen) {
      setShowOnboarding(true);
    }
  }, []);

  const handleOnboardingClose = () => {
    localStorage.setItem(ONBOARDING_KEY, '1');
    setShowOnboarding(false);
  };

  return (
    <BrowserRouter>
      <AudioEngineProvider>
        <div className="min-h-screen bg-[#0b0d12] flex flex-col">
          <Nav />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Navigate to="/reference" replace />} />
              <Route path="/reference" element={<ReferencePage />} />
              <Route path="/sandbox" element={<SandboxPage />} />
              <Route path="/trainer" element={<EarTrainerPage />} />
            </Routes>
          </main>
        </div>
        {showOnboarding && <OnboardingModal onClose={handleOnboardingClose} />}
      </AudioEngineProvider>
    </BrowserRouter>
  );
}
