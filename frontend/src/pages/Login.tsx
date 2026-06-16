import { useState } from 'react';
import { Box, Card, TextField, Button, Typography, Container, Tabs, Tab } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import YouTubeIcon from '@mui/icons-material/YouTube';
import { authAPI } from '../services/api';

export default function Login() {
  const [tab, setTab] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault(); 
  setLoading(true); 
  setError('');
  try {
    const res = await authAPI.login(email, password);
    const token = res.data.access_token || res.data.token;
    if (token) {
      localStorage.setItem('token', token);
      // Force a full page reload to re-check auth
      window.location.href = '/';
    } else {
      setError('No token received');
    }
  } catch (e: any) { 
    setError(e.response?.data?.detail || 'Invalid credentials'); 
  }
  setLoading(false);
};

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      await authAPI.register({ email, username, password, full_name: fullName });
      setTab(0); setError('Account created! Please login.');
    } catch (e: any) { setError(e.response?.data?.detail || 'Failed'); }
    setLoading(false);
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <YouTubeIcon sx={{ fontSize: 60, color: '#FF0000', mb: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>YouTube AI Creator</Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>Create amazing videos with AI - Free</Typography>
        <Card sx={{ p: 4, width: '100%' }}>
          <Tabs value={tab} onChange={(_,v)=>setTab(v)} sx={{ mb: 3 }}><Tab label="Login" /><Tab label="Register" /></Tabs>
          {error && <Typography color={error.includes('created')?'green':'red'} sx={{ mb: 2 }}>{error}</Typography>}
          {tab === 0 ? (
            <form onSubmit={handleLogin}>
              <TextField fullWidth label="Email" value={email} onChange={e=>setEmail(e.target.value)} margin="normal" required />
              <TextField fullWidth label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} margin="normal" required />
              <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 3 }}>{loading?'Signing in...':'Sign In'}</Button>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <TextField fullWidth label="Full Name" value={fullName} onChange={e=>setFullName(e.target.value)} margin="normal" />
              <TextField fullWidth label="Username" value={username} onChange={e=>setUsername(e.target.value)} margin="normal" required />
              <TextField fullWidth label="Email" value={email} onChange={e=>setEmail(e.target.value)} margin="normal" required />
              <TextField fullWidth label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} margin="normal" required />
              <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 3 }}>{loading?'Creating...':'Create Account'}</Button>
            </form>
          )}
        </Card>
      </Box>
    </Container>
  );
}