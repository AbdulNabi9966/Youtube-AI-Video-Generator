import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, Button, TextField, MenuItem, Stack, Alert, Chip, Slider,
  Switch, LinearProgress, CircularProgress, Paper
} from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import DownloadIcon from '@mui/icons-material/Download';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ImageIcon from '@mui/icons-material/Image';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import ManIcon from '@mui/icons-material/Man';
import WomanIcon from '@mui/icons-material/Woman';
import LogoutIcon from '@mui/icons-material/Logout';
import SettingsIcon from '@mui/icons-material/Settings';
import { useNavigate } from 'react-router-dom';
import { settingsAPI, videoAPI } from '../services/api';

const API = 'http://localhost:8000';

interface LangVoices {
  female: string;
  male: string;
}

const languages: { code: string; name: string; voices: LangVoices }[] = [
  { code: 'english', name: '🇺🇸 English', voices: { female: 'en-US-AriaNeural', male: 'en-US-GuyNeural' } },
  { code: 'hindi', name: '🇮🇳 हिंदी', voices: { female: 'hi-IN-SwaraNeural', male: 'hi-IN-MadhurNeural' } },
  { code: 'telugu', name: '🇮🇳 తెలుగు', voices: { female: 'te-IN-ShrutiNeural', male: 'te-IN-MohanNeural' } },
  { code: 'tamil', name: '🇮🇳 தமிழ்', voices: { female: 'ta-IN-PallaviNeural', male: 'ta-IN-ValluvarNeural' } },
  { code: 'spanish', name: '🇪🇸 Español', voices: { female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural' } },
  { code: 'french', name: '🇫🇷 Français', voices: { female: 'fr-FR-DeniseNeural', male: 'fr-FR-HenriNeural' } },
  { code: 'german', name: '🇩🇪 Deutsch', voices: { female: 'de-DE-KatjaNeural', male: 'de-DE-ConradNeural' } },
  { code: 'japanese', name: '🇯🇵 日本語', voices: { female: 'ja-JP-NanamiNeural', male: 'ja-JP-KeitaNeural' } },
  { code: 'korean', name: '🇰🇷 한국어', voices: { female: 'ko-KR-SunHiNeural', male: 'ko-KR-InJoonNeural' } },
];

export default function VideoCreator() {
  const [topic, setTopic] = useState('');
  const [scenes, setScenes] = useState(10);
  const [style, setStyle] = useState('documentary');
  const [language, setLanguage] = useState('english');
  const [gender, setGender] = useState('female');
  const [resolution, setResolution] = useState('1920x1080');
  const [voiceover, setVoiceover] = useState(true);
  const [music, setMusic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [video, setVideo] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [videoInfo, setVideoInfo] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => { fetchKeys(); }, []);

  const fetchKeys = async () => {
    try {
      const res = await settingsAPI.getKeys();
      setApiKeys(res.data || []);
    } catch (e) {}
  };

  const hasKey = (name: string) => apiKeys.some(k => k.service_name === name);
  const currentVoice = (languages.find(l => l.code === language)?.voices as unknown as Record<string, string>)?.[gender] || 'en-US-AriaNeural';

  const generate = async () => {
    if (!topic.trim()) return;
    setLoading(true); setProgress(0); setMsg(''); setVideo(''); setThumbnail('');
    
    const interval = setInterval(() => setProgress(p => Math.min(p + Math.random() * 10, 90)), 500);
    
    try {
      const res = await videoAPI.generate({ topic, num_scenes: scenes, style, language, gender, resolution, voiceover, music });
      clearInterval(interval); setProgress(100);
      
      if (res.data?.url) {
        setVideo(`${API}${res.data.url}`);
        if (res.data.thumbnail_url) setThumbnail(`${API}${res.data.thumbnail_url}`);
        setVideoInfo(res.data);
        setMsg(`✅ ${res.data.title} - ${res.data.scenes} scenes | ${(res.data.size/1024/1024).toFixed(1)} MB`);
        setMsgType('success');
      }
    } catch (e: any) {
      clearInterval(interval); setProgress(0);
      setMsg(e.response?.data?.detail || 'Failed');
      setMsgType('error');
    }
    setLoading(false);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1300, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
            <VideocamIcon sx={{ color: '#FF0000', mr: 1, fontSize: 40 }} />
            AI Video Creator
          </Typography>
          <Typography color="text.secondary">Script → Images → Voiceover → Music → Thumbnail → Video</Typography>
        </Box>
        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
          <Button size="small" onClick={() => navigate('/script')} startIcon={<AutoAwesomeIcon />}>Script</Button>
          <Button size="small" onClick={() => navigate('/image')} startIcon={<ImageIcon />}>Images</Button>
          <Button size="small" onClick={() => navigate('/voice')} startIcon={<RecordVoiceOverIcon />}>Voice</Button>
          <Button size="small" onClick={() => navigate('/settings')} startIcon={<SettingsIcon />}>Settings</Button>
          <Button size="small" color="error" onClick={() => { localStorage.removeItem('token'); navigate('/login'); }} startIcon={<LogoutIcon />}>Logout</Button>
        </Stack>
      </Box>

      {msg && <Alert severity={msgType} sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

      <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {/* Settings Panel */}
        <Box sx={{ width: { xs: '100%', md: 420 } }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>Video Settings</Typography>
            
            <TextField select fullWidth label="Topic" value={topic} onChange={e => setTopic(e.target.value)} margin="dense">
              <MenuItem value="">Custom topic...</MenuItem>
              {['Space Exploration','AI Revolution','Ocean Mysteries','Ancient Civilizations','Future Tech','Healthy Living'].map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
            <TextField fullWidth label="Custom Topic" value={topic} onChange={e => setTopic(e.target.value)} margin="dense" placeholder="e.g., How to Make Perfect Coffee" />
            
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <TextField select fullWidth label="Style" value={style} onChange={e => setStyle(e.target.value)} size="small">
                {['documentary','tutorial','educational','vlog','review','storytelling'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</MenuItem>)}
              </TextField>
              <TextField select fullWidth label="Resolution" value={resolution} onChange={e => setResolution(e.target.value)} size="small">
                <MenuItem value="1920x1080">Full HD</MenuItem>
                <MenuItem value="1280x720">HD</MenuItem>
                <MenuItem value="3840x2160">4K</MenuItem>
                <MenuItem value="1080x1920">Shorts</MenuItem>
              </TextField>
            </Stack>

            <Box sx={{ mt: 2 }}>
              <Typography variant="body2">Scenes: <b>{scenes}</b> ({(scenes*5/60).toFixed(1)} min)</Typography>
              <Slider value={scenes} onChange={(_,v) => setScenes(v as number)} min={3} max={50} step={1} size="small" />
            </Box>

            <TextField select fullWidth label="Language" value={language} onChange={e => setLanguage(e.target.value)} size="small" sx={{ mt: 1 }}>
              {languages.map(l => <MenuItem key={l.code} value={l.code}>{l.name}</MenuItem>)}
            </TextField>

            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button variant={gender==='male'?'contained':'outlined'} startIcon={<ManIcon/>} onClick={()=>setGender('male')} fullWidth size="small">Male</Button>
              <Button variant={gender==='female'?'contained':'outlined'} startIcon={<WomanIcon/>} onClick={()=>setGender('female')} fullWidth size="small">Female</Button>
            </Stack>

            <Paper sx={{ p: 1.5, mt: 1, bgcolor: '#2A2A2A' }}>
              <Typography variant="caption" color="text.secondary">Selected Voice:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{currentVoice}</Typography>
            </Paper>

            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}><Switch size="small" checked={voiceover} onChange={e=>setVoiceover(e.target.checked)} /><RecordVoiceOverIcon sx={{ mr: 0.5, fontSize: 18 }} /><Typography variant="caption">Voice</Typography></Box>
              <Box sx={{ display: 'flex', alignItems: 'center' }}><Switch size="small" checked={music} onChange={e=>setMusic(e.target.checked)} /><MusicNoteIcon sx={{ mr: 0.5, fontSize: 18 }} /><Typography variant="caption">Music</Typography></Box>
            </Stack>

            <Button fullWidth variant="contained" size="large" onClick={generate} disabled={loading || !topic.trim()}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AutoAwesomeIcon />} sx={{ mt: 2, py: 1.2 }}>
              {loading ? `Creating... ${Math.floor(progress)}%` : '🚀 Generate Complete Video'}
            </Button>
            {loading && <LinearProgress variant="determinate" value={progress} sx={{ mt: 1, height: 6, borderRadius: 3 }} />}
          </Card>

          {/* API Status */}
          <Card sx={{ p: 2, mt: 2, bgcolor: '#1A1A1A' }}>
            <Typography variant="subtitle2" gutterBottom>API Status:</Typography>
            <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
              <Chip label={hasKey('gemini') || hasKey('openai') ? '🧠 AI Script' : '📝 Template'} size="small" color={hasKey('gemini')||hasKey('openai')?'success':'default'} />
              <Chip label={hasKey('stability') || hasKey('leonardo') ? '🎯 AI Images' : '🎨 Gradient'} size="small" color={hasKey('stability')||hasKey('leonardo')?'success':'default'} />
              <Chip label={hasKey('elevenlabs') ? '🎤 ElevenLabs' : '🎤 Edge TTS'} size="small" color={hasKey('elevenlabs')?'success':'default'} />
              <Chip label="🎬 FFmpeg" size="small" color="success" />
            </Stack>
          </Card>
        </Box>

        {/* Preview Panel */}
        <Box sx={{ flex: 1, minWidth: 300 }}>
          {video ? (
            <Box>
              <Card sx={{ p: 3, border: '2px solid #4CAF50', mb: 2 }}>
                <Typography variant="h6" sx={{ color: '#4CAF50', mb: 2 }}>✅ Video Ready!</Typography>
                <video controls poster={thumbnail} style={{ width: '100%', borderRadius: 8, marginBottom: 16 }}>
                  <source src={video} type="video/mp4" />
                </video>
                <Stack direction="row" spacing={2}>
                  <Button variant="contained" startIcon={<DownloadIcon />} fullWidth href={video} download>Download</Button>
                </Stack>
              </Card>
              {videoInfo && (
                <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }}>
                  <Chip label={`${videoInfo.scenes} Scenes`} color="primary" size="small" />
                  <Chip label={`${(videoInfo.size/1024/1024).toFixed(1)} MB`} color="secondary" size="small" />
                  {videoInfo.has_voice && <Chip label="🔊 Voice" color="success" size="small" />}
                  {videoInfo.has_music && <Chip label="🎵 Music" color="warning" size="small" />}
                  {videoInfo.has_thumbnail && <Chip label="🖼️ Thumbnail" color="error" size="small" />}
                </Stack>
              )}
              {thumbnail && <img src={thumbnail} alt="Thumbnail" style={{ width: '100%', borderRadius: 8, maxHeight: 200, objectFit: 'cover' }} />}
            </Box>
          ) : (
            <Card sx={{ p: 6, textAlign: 'center', minHeight: 400, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
              <VideocamIcon sx={{ fontSize: 80, color: '#666', mb: 2 }} />
              <Typography variant="h5" gutterBottom>Your Video Will Appear Here</Typography>
              <Typography color="text.secondary" sx={{ mb: 3 }}>Enter a topic and click Generate</Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                <Chip icon={<AutoAwesomeIcon />} label="AI Script" />
                <Chip icon={<ImageIcon />} label="AI Images" />
                <Chip icon={<RecordVoiceOverIcon />} label="AI Voice" />
                <Chip icon={<MusicNoteIcon />} label="Music" />
                <Chip label="Thumbnail" />
              </Stack>
            </Card>
          )}
        </Box>
      </Box>
    </Box>
  );
}
