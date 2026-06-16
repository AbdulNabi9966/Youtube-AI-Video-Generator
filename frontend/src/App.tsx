import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, createTheme } from '@mui/material';
import VideoCreator from './pages/VideoCreator';
import ScriptGenerator from './pages/ScriptGenerator';
import ImageGenerator from './pages/ImageGenerator';
import VoiceGenerator from './pages/VoiceGenerator';
import Settings from './pages/Settings';
import Login from './pages/Login';

const theme = createTheme({
  palette: { mode: 'dark', primary: { main: '#FF0000' }, background: { default: '#0F0F0F', paper: '#1F1F1F' } },
  typography: { fontFamily: '"Roboto", "Arial", sans-serif' },
});

// Protected Route component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <VideoCreator />
            </ProtectedRoute>
          } />
          <Route path="/script" element={
            <ProtectedRoute>
              <ScriptGenerator />
            </ProtectedRoute>
          } />
          <Route path="/image" element={
            <ProtectedRoute>
              <ImageGenerator />
            </ProtectedRoute>
          } />
          <Route path="/voice" element={
            <ProtectedRoute>
              <VoiceGenerator />
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}