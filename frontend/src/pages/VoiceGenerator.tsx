import { useState, useEffect } from 'react';
import { Box, Typography, Card, Button, TextField, MenuItem, Stack, Alert, CircularProgress, Chip, IconButton, Paper } from '@mui/material';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import DownloadIcon from '@mui/icons-material/Download';
import ManIcon from '@mui/icons-material/Man';
import WomanIcon from '@mui/icons-material/Woman';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { settingsAPI, voiceAPI } from '../services/api';

const API = 'http://localhost:8000';

const voiceOptions = [
  { language: 'english', name: 'English', voices: [
    { id: 'en-US-AriaNeural', name: 'Aria', gender: 'female', style: 'Natural' },
    { id: 'en-US-JennyNeural', name: 'Jenny', gender: 'female', style: 'Friendly' },
    { id: 'en-US-GuyNeural', name: 'Guy', gender: 'male', style: 'Professional' },
    { id: 'en-US-DavisNeural', name: 'Davis', gender: 'male', style: 'Deep' },
    { id: 'en-GB-SoniaNeural', name: 'Sonia', gender: 'female', style: 'British' },
    { id: 'en-GB-RyanNeural', name: 'Ryan', gender: 'male', style: 'British' },
  ]},
  { language: 'hindi', name: 'हिंदी', voices: [
    { id: 'hi-IN-SwaraNeural', name: 'Swara', gender: 'female', style: 'Natural' },
    { id: 'hi-IN-MadhurNeural', name: 'Madhur', gender: 'male', style: 'Natural' },
  ]},
  { language: 'telugu', name: 'తెలుగు', voices: [
    { id: 'te-IN-ShrutiNeural', name: 'Shruti', gender: 'female', style: 'Natural' },
    { id: 'te-IN-MohanNeural', name: 'Mohan', gender: 'male', style: 'Natural' },
  ]},
  { language: 'tamil', name: 'தமிழ்', voices: [
    { id: 'ta-IN-PallaviNeural', name: 'Pallavi', gender: 'female', style: 'Natural' },
    { id: 'ta-IN-ValluvarNeural', name: 'Valluvar', gender: 'male', style: 'Natural' },
  ]},
];

const samples = [
  { text: 'Hello! Welcome to this amazing video about technology and innovation.', lang: 'english', gender: 'female' },
  { text: 'Namaste! Aaj hum technology ke baare mein baat karenge.', lang: 'hindi', gender: 'female' },
  { text: 'Namaskaram! Ee roju technology gurinchi matladukundam.', lang: 'telugu', gender: 'male' },
];

export default function VoiceGenerator() {
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('english');
  const [gender, setGender] = useState('female');
  const [selectedVoice, setSelectedVoice] = useState('en-US-AriaNeural');
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const navigate = useNavigate();

  const currentLangVoices = voiceOptions.find(v => v.language === language)?.voices || [];
  const filteredVoices = currentLangVoices.filter(v => v.gender === gender);
  const hasElevenLabs = apiKeys.some(k => k.service_name === 'elevenlabs');

  useEffect(() => { fetchKeys(); }, []);

  useEffect(() => {
    const defaultVoice = filteredVoices[0]?.id;
    if (defaultVoice) setSelectedVoice(defaultVoice);
  }, [language, gender]);

  const fetchKeys = async () => {
    try { const res = await settingsAPI.getKeys(); setApiKeys(res.data || []); } catch (e) {}
  };

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setLoading(true); setError(''); setAudioUrl('');
    try {
      const res = await voiceAPI.generate({ text, language, gender });
      setAudioUrl(`${API}${res.data.url}`);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed');
    }
    setLoading(false);
  };

  return (
    <Box sx={{ p: 4, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/')} sx={{ color: '#FF0000' }}><ArrowBackIcon /></IconButton>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}><RecordVoiceOverIcon sx={{ color: '#FF0000', mr: 1 }} />AI Voice Generator</Typography>
          <Typography color="text.secondary">Natural voices in multiple languages</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <Box sx={{ width: { xs: '100%', md: '60%' } }}>
          <Card sx={{ p: 3 }}>
            <TextField fullWidth multiline rows={6} label="Text to Speak" value={text} onChange={e => setText(e.target.value)} margin="dense" />
            
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 1 }}>
              <TextField select fullWidth label="Language" value={language} onChange={e => setLanguage(e.target.value)} size="small">
                {voiceOptions.map(l => <MenuItem key={l.language} value={l.language}>{l.name}</MenuItem>)}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button variant={gender==='male'?'contained':'outlined'} startIcon={<ManIcon/>} onClick={()=>setGender('male')} fullWidth size="small">Male</Button>
              <Button variant={gender==='female'?'contained':'outlined'} startIcon={<WomanIcon/>} onClick={()=>setGender('female')} fullWidth size="small">Female</Button>
            </Stack>

            {/* Available Voices */}
            <Paper sx={{ p: 1.5, mt: 1, bgcolor: '#2A2A2A' }}>
              <Typography variant="caption" color="text.secondary">Available {gender} voices for {language}:</Typography>
              <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap' }}>
                {filteredVoices.map(v => (
                  <Chip key={v.id} label={`${v.name} (${v.style})`} size="small"
                    color={selectedVoice===v.id ? 'primary' : 'default'}
                    onClick={()=>setSelectedVoice(v.id)} sx={{cursor:'pointer'}} />
                ))}
              </Stack>
            </Paper>

            <Button fullWidth variant="contained" size="large" onClick={handleGenerate} disabled={loading || !text.trim()}
              startIcon={loading ? <CircularProgress size={20} /> : <RecordVoiceOverIcon />} sx={{ mt: 2 }}>
              {loading ? 'Generating...' : 'Generate Voiceover'}
            </Button>
          </Card>

          <Typography variant="subtitle2" sx={{ mt: 2 }}>Samples:</Typography>
          <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap' }}>
            {samples.map((s,i) => (
              <Chip key={i} label={`${s.lang}: ${s.text.substring(0,30)}...`} size="small"
                onClick={()=>{setText(s.text); setLanguage(s.lang); setGender(s.gender);}} variant="outlined" sx={{cursor:'pointer'}} />
            ))}
          </Stack>

          {/* API Status */}
          <Card sx={{ p: 1.5, mt: 2, bgcolor: '#1A1A1A' }}>
            <Typography variant="caption">Voice Provider: {hasElevenLabs ? '🎤 ElevenLabs (Premium)' : '🎤 Microsoft Edge TTS (Free)'}</Typography>
          </Card>
        </Box>

        <Box sx={{ width: { xs: '100%', md: 'calc(40% - 32px)' } }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Preview</Typography>
            {audioUrl ? (
              <Box>
                <audio controls style={{ width: '100%', marginBottom: 16 }}><source src={audioUrl} type="audio/mpeg" /></audio>
                <Button variant="contained" startIcon={<DownloadIcon/>} fullWidth href={audioUrl} download>Download MP3</Button>
              </Box>
            ) : (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <RecordVoiceOverIcon sx={{ fontSize: 60, color: '#666', mb: 2 }} />
                <Typography color="text.secondary">Generate voice to preview</Typography>
              </Box>
            )}
          </Card>
        </Box>
      </Box>
    </Box>
  );
}
