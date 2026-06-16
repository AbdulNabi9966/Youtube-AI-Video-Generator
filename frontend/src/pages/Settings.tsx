import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, Button, TextField, MenuItem, Stack, Alert, Switch, Slider,
  IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Tabs, Tab
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import KeyIcon from '@mui/icons-material/Key';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ImageIcon from '@mui/icons-material/Image';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import VideocamIcon from '@mui/icons-material/Videocam';
import { useNavigate } from 'react-router-dom';
import { settingsAPI } from '../services/api';

const languages = [
  { code: 'english', name: '🇺🇸 English' }, { code: 'hindi', name: '🇮🇳 हिंदी' },
  { code: 'telugu', name: '🇮🇳 తెలుగు' }, { code: 'tamil', name: '🇮🇳 தமிழ்' },
  { code: 'spanish', name: '🇪🇸 Español' }, { code: 'french', name: '🇫🇷 Français' },
  { code: 'german', name: '🇩🇪 Deutsch' }, { code: 'japanese', name: '🇯🇵 日本語' },
  { code: 'korean', name: '🇰🇷 한국어' },
];

const predefinedServices: Record<string, { name: string; key: string; dailyLimit: number; url: string }[]> = {
  script: [
    { name: 'Google Gemini Flash', key: 'gemini', dailyLimit: 100, url: 'https://aistudio.google.com/app/apikey' },
    { name: 'OpenAI ChatGPT', key: 'openai', dailyLimit: 50, url: 'https://platform.openai.com/api-keys' },
    { name: 'DeepSeek AI', key: 'deepseek', dailyLimit: 100, url: 'https://platform.deepseek.com/api_keys' },
    { name: 'Claude Anthropic', key: 'claude', dailyLimit: 50, url: 'https://console.anthropic.com/' },
  ],
  image: [
    { name: 'Stability AI', key: 'stability', dailyLimit: 25, url: 'https://platform.stability.ai/' },
    { name: 'Leonardo AI', key: 'leonardo', dailyLimit: 150, url: 'https://app.leonardo.ai/api-access' },
    { name: 'Hugging Face', key: 'huggingface', dailyLimit: 500, url: 'https://huggingface.co/settings/tokens' },
    { name: 'Replicate', key: 'replicate', dailyLimit: 200, url: 'https://replicate.com/account/api-tokens' },
    { name: 'Pexels (Stock)', key: 'pexels', dailyLimit: 200, url: 'https://www.pexels.com/api/' },
  ],
  voice: [
    { name: 'ElevenLabs', key: 'elevenlabs', dailyLimit: 10000, url: 'https://elevenlabs.io/app/settings/api-keys' },
    { name: 'Play.ht', key: 'playht', dailyLimit: 5000, url: 'https://play.ht/studio/api-keys' },
    { name: 'Murf AI', key: 'murf', dailyLimit: 5000, url: 'https://murf.ai/api' },
  ],
  music: [
    { name: 'Epidemic Sound', key: 'epidemic', dailyLimit: 100, url: 'https://www.epidemicsound.com/' },
    { name: 'Artlist', key: 'artlist', dailyLimit: 100, url: 'https://artlist.io/' },
    { name: 'Uppbeat', key: 'uppbeat', dailyLimit: 200, url: 'https://uppbeat.io/' },
  ],
  video: [
    { name: 'Shotstack', key: 'shotstack', dailyLimit: 50, url: 'https://shotstack.io/' },
    { name: 'Creatomate', key: 'creatomate', dailyLimit: 50, url: 'https://creatomate.com/' },
  ],
};

export default function Settings() {
  const [tabValue, setTabValue] = useState(0);
  const [settings, setSettings] = useState<any>({
    language: 'english', gender: 'female', resolution: '1920x1080',
    voiceover: true, music: true, max_scenes: 30, scene_duration: 5,
  });
  const [keys, setKeys] = useState<any[]>([]);
  const [newKey, setNewKey] = useState({ service_name: '', api_key: '', api_type: 'image', daily_limit: 100 });
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');
  const navigate = useNavigate();

  useEffect(() => { fetchSettings(); fetchKeys(); }, []);

  const fetchSettings = async () => {
    try { const res = await settingsAPI.get(); setSettings(res.data); } catch (e) {}
  };

  const fetchKeys = async () => {
    try { const res = await settingsAPI.getKeys(); setKeys(res.data || []); } catch (e) {}
  };

  const saveSettings = async () => {
    try {
      await settingsAPI.update(settings);
      setMsg('Settings saved!'); setMsgType('success');
    } catch (e: any) {
      setMsg('Failed to save'); setMsgType('error');
    }
  };

  const addKey = async () => {
    if (!newKey.service_name || !newKey.api_key) return;
    try {
      await settingsAPI.addKey(newKey);
      setNewKey({ service_name: '', api_key: '', api_type: 'image', daily_limit: 100 });
      fetchKeys();
      setMsg('API key added!'); setMsgType('success');
    } catch (e: any) {
      setMsg(e.response?.data?.detail || 'Failed'); setMsgType('error');
    }
  };

  const deleteKey = async (id: string) => {
    try {
      await settingsAPI.deleteKey(id);
      fetchKeys();
      setMsg('Key deleted!'); setMsgType('success');
    } catch (e) {
      setMsg('Failed to delete'); setMsgType('error');
    }
  };

  const quickAdd = (service: any, type: string) => {
    setNewKey({ service_name: service.key, api_key: '', api_type: type, daily_limit: service.dailyLimit });
  };

  return (
    <Box sx={{ p: 4, maxWidth: 1100, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/')} sx={{ color: '#FF0000' }}><ArrowBackIcon /></IconButton>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}><SettingsIcon sx={{ color: '#FF0000', mr: 1 }} />Settings</Typography>
          <Typography color="text.secondary">Manage API keys and default preferences</Typography>
        </Box>
      </Box>

      {msg && <Alert severity={msgType} sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

      {/* Tabs */}
      <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ mb: 3 }}>
        <Tab icon={<KeyIcon />} label="API Keys" />
        <Tab icon={<SettingsIcon />} label="Preferences" />
      </Tabs>

      {/* Tab 0: API Keys */}
      {tabValue === 0 && (
        <Box>
          {/* Add Key Form */}
          <Card sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Add API Key</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ flexWrap: 'wrap' }}>
              <TextField select label="Type" value={newKey.api_type} onChange={e => setNewKey({ ...newKey, api_type: e.target.value })} size="small" sx={{ minWidth: 110 }}>
                <MenuItem value="script">📝 Script</MenuItem>
                <MenuItem value="image">🖼️ Image</MenuItem>
                <MenuItem value="voice">🎤 Voice</MenuItem>
                <MenuItem value="music">🎵 Music</MenuItem>
                <MenuItem value="video">🎬 Video</MenuItem>
              </TextField>
              <TextField label="Service" value={newKey.service_name} onChange={e => setNewKey({ ...newKey, service_name: e.target.value })} size="small" sx={{ minWidth: 130 }} placeholder="e.g., gemini" />
              <TextField label="API Key" value={newKey.api_key} onChange={e => setNewKey({ ...newKey, api_key: e.target.value })} size="small" type="password" sx={{ minWidth: 220 }} placeholder="Paste your key" />
              <TextField label="Daily Limit" value={newKey.daily_limit} onChange={e => setNewKey({ ...newKey, daily_limit: parseInt(e.target.value) || 100 })} size="small" type="number" sx={{ minWidth: 90 }} />
              <Button variant="contained" startIcon={<AddIcon />} onClick={addKey} size="small">Add Key</Button>
            </Stack>
          </Card>

          {/* Quick Add Services */}
          <Card sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Quick Add Services (Click to fill form)</Typography>
            {Object.entries(predefinedServices).map(([type, services]) => (
              <Box key={type} sx={{ mb: 2 }}>
                <Chip 
                  icon={type === 'script' ? <AutoAwesomeIcon /> : type === 'image' ? <ImageIcon /> : type === 'voice' ? <RecordVoiceOverIcon /> : type === 'music' ? <MusicNoteIcon /> : <VideocamIcon />}
                  label={type.toUpperCase()} size="small" color="primary" sx={{ mr: 1, mb: 0.5 }} 
                />
                {services.map(s => (
                  <Chip
                    key={s.key} label={`${s.name} (${s.dailyLimit}/day)`} size="small"
                    variant={keys.some(k => k.service_name === s.key) ? 'filled' : 'outlined'}
                    color={keys.some(k => k.service_name === s.key) ? 'success' : 'default'}
                    sx={{ mr: 0.5, mb: 0.5, cursor: 'pointer' }}
                    onClick={() => quickAdd(s, type)}
                  />
                ))}
              </Box>
            ))}
          </Card>

          {/* Keys Table */}
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Your API Keys ({keys.length})</Typography>
            {keys.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <KeyIcon sx={{ fontSize: 50, color: '#666', mb: 1 }} />
                <Typography color="text.secondary">No API keys added yet</Typography>
                <Typography variant="caption" color="text.secondary">App works FREE without any keys! Add keys for premium quality.</Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} sx={{ bgcolor: '#1A1A1A' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Service</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Daily Limit</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {keys.map(k => (
                      <TableRow key={k.id}>
                        <TableCell><Chip label={k.service_name} size="small" color="primary" /></TableCell>
                        <TableCell>
                          <Chip 
                            label={k.api_type} size="small"
                            color={k.api_type === 'script' ? 'primary' : k.api_type === 'image' ? 'secondary' : k.api_type === 'voice' ? 'success' : 'warning'}
                          />
                        </TableCell>
                        <TableCell>{k.daily_limit}</TableCell>
                        <TableCell><Chip label="Active" size="small" color="success" /></TableCell>
                        <TableCell>
                          <IconButton size="small" color="error" onClick={() => deleteKey(k.id)}><DeleteIcon fontSize="small" /></IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        </Box>
      )}

      {/* Tab 1: Preferences */}
      {tabValue === 1 && (
        <Card sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Default Preferences</Typography>
          
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2, flexWrap: 'wrap' }}>
            <TextField select label="Language" value={settings.language || 'english'} onChange={e => setSettings({ ...settings, language: e.target.value })} sx={{ minWidth: 160 }} size="small">
              {languages.map(l => <MenuItem key={l.code} value={l.code}>{l.name}</MenuItem>)}
            </TextField>
            <TextField select label="Gender" value={settings.gender || 'female'} onChange={e => setSettings({ ...settings, gender: e.target.value })} sx={{ minWidth: 120 }} size="small">
              <MenuItem value="female">👩 Female</MenuItem>
              <MenuItem value="male">👨 Male</MenuItem>
            </TextField>
            <TextField select label="Resolution" value={settings.resolution || '1920x1080'} onChange={e => setSettings({ ...settings, resolution: e.target.value })} sx={{ minWidth: 160 }} size="small">
              <MenuItem value="1920x1080">Full HD (1920×1080)</MenuItem>
              <MenuItem value="1280x720">HD (1280×720)</MenuItem>
              <MenuItem value="3840x2160">4K (3840×2160)</MenuItem>
              <MenuItem value="1080x1920">Shorts (1080×1920)</MenuItem>
            </TextField>
          </Stack>

          <Stack direction="row" spacing={3} sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Switch checked={settings.voiceover !== false} onChange={e => setSettings({ ...settings, voiceover: e.target.checked })} />
              <RecordVoiceOverIcon sx={{ mr: 0.5, fontSize: 20 }} />
              <Typography variant="body2">Voiceover</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Switch checked={settings.music !== false} onChange={e => setSettings({ ...settings, music: e.target.checked })} />
              <MusicNoteIcon sx={{ mr: 0.5, fontSize: 20 }} />
              <Typography variant="body2">Background Music</Typography>
            </Box>
          </Stack>

          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" gutterBottom>Max Scenes: <b>{settings.max_scenes || 30}</b></Typography>
            <Slider value={settings.max_scenes || 30} onChange={(_, v) => setSettings({ ...settings, max_scenes: v as number })} min={3} max={100} step={1} size="small" sx={{ maxWidth: 400 }} />
          </Box>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" gutterBottom>Scene Duration: <b>{settings.scene_duration || 5}s</b></Typography>
            <Slider value={settings.scene_duration || 5} onChange={(_, v) => setSettings({ ...settings, scene_duration: v as number })} min={2} max={10} step={1} size="small" sx={{ maxWidth: 400 }} />
          </Box>

          <Button variant="contained" startIcon={<SaveIcon />} onClick={saveSettings} size="large">Save Preferences</Button>
        </Card>
      )}
    </Box>
  );
}
