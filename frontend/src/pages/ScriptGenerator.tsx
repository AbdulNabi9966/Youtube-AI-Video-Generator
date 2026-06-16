import { useState, useEffect } from 'react';
import { Box, Typography, Card, Button, TextField, MenuItem, Stack, Alert, Chip, CircularProgress, Paper, IconButton } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { settingsAPI, scriptAPI } from '../services/api';

const languages = [
  { code: 'english', name: '🇺🇸 English' }, { code: 'hindi', name: '🇮🇳 हिंदी' }, { code: 'telugu', name: '🇮🇳 తెలుగు' },
  { code: 'tamil', name: '🇮🇳 தமிழ்' }, { code: 'spanish', name: '🇪🇸 Español' }, { code: 'french', name: '🇫🇷 Français' },
];

const styles = ['documentary', 'tutorial', 'educational', 'entertainment', 'vlog', 'review', 'storytelling'];

const aiProviders = [
  { key: 'gemini', name: 'Google Gemini', icon: '🧠', color: 'primary' },
  { key: 'openai', name: 'OpenAI ChatGPT', icon: '💬', color: 'secondary' },
  { key: 'deepseek', name: 'DeepSeek AI', icon: '🔍', color: 'info' },
  { key: 'template', name: 'Template (Free)', icon: '📝', color: 'default' },
];

export default function ScriptGenerator() {
  const [topic, setTopic] = useState('');
  const [numScenes, setNumScenes] = useState(5);
  const [style, setStyle] = useState('documentary');
  const [language, setLanguage] = useState('english');
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState<any>(null);
  const [error, setError] = useState('');
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => { fetchKeys(); }, []);

  const fetchKeys = async () => {
    try { const res = await settingsAPI.getKeys(); setApiKeys(res.data || []); } catch (e) {}
  };

  const hasKey = (name: string) => apiKeys.some(k => k.service_name === name);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true); setError(''); setScript(null);
    try {
      const res = await scriptAPI.generate({ topic, num_scenes: numScenes, style, language });
      setScript(res.data.script);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed');
    }
    setLoading(false);
  };

  return (
    <Box sx={{ p: 4, maxWidth: 1300, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/')} sx={{ color: '#FF0000' }}><ArrowBackIcon /></IconButton>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}><AutoAwesomeIcon sx={{ color: '#FF0000', mr: 1 }} />AI Script Generator</Typography>
          <Typography color="text.secondary">Generate scripts with multiple AI providers</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <Box sx={{ width: { xs: '100%', md: 400 } }}>
          <Card sx={{ p: 3, mb: 2 }}>
            <Typography variant="h6" gutterBottom>Script Settings</Typography>
            <TextField select fullWidth label="Topic" value={topic} onChange={e => setTopic(e.target.value)} margin="dense">
              <MenuItem value="">Custom topic...</MenuItem>
              {['Space Exploration','AI Revolution','Ocean Mysteries','Ancient Egypt','Future Tech'].map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
            <TextField fullWidth label="Custom Topic" value={topic} onChange={e => setTopic(e.target.value)} margin="dense" />
            <TextField select fullWidth label="Style" value={style} onChange={e => setStyle(e.target.value)} margin="dense">
              {styles.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </TextField>
            <TextField select fullWidth label="Language" value={language} onChange={e => setLanguage(e.target.value)} margin="dense">
              {languages.map(l => <MenuItem key={l.code} value={l.code}>{l.name}</MenuItem>)}
            </TextField>
            <TextField fullWidth label="Scenes" type="number" value={numScenes} onChange={e => setNumScenes(parseInt(e.target.value)||5)} margin="dense" />
            <Button fullWidth variant="contained" size="large" onClick={handleGenerate} disabled={loading || !topic.trim()}
              startIcon={loading ? <CircularProgress size={20} /> : <AutoAwesomeIcon />} sx={{ mt: 2 }}>
              {loading ? 'Generating...' : 'Generate Script'}
            </Button>
          </Card>

          {/* Available AI Providers */}
          <Card sx={{ p: 2, bgcolor: '#1A1A1A' }}>
            <Typography variant="subtitle2" gutterBottom>Available AI:</Typography>
            <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
              {aiProviders.map(p => (
                <Chip key={p.key} icon={<span>{p.icon}</span>} label={p.name} size="small"
                  color={hasKey(p.key) || p.key==='template' ? 'success' : 'default'}
                  variant={hasKey(p.key) || p.key==='template' ? 'filled' : 'outlined'} />
              ))}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Priority: Gemini → ChatGPT → DeepSeek → Template
            </Typography>
          </Card>
        </Box>

        <Box sx={{ flex: 1, minWidth: 300 }}>
          {script ? (
            <Card sx={{ p: 3 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{script.title}</Typography>
                <Button startIcon={<ContentCopyIcon />} size="small" onClick={() => navigator.clipboard.writeText(script.scenes?.map((s:any)=>s.narration).join('\n\n')||'')}>Copy</Button>
              </Stack>
              <Typography color="text.secondary" sx={{ mb: 2 }}>{script.description}</Typography>
              <Chip label={`${script.scenes?.length||0} Scenes`} color="primary" size="small" sx={{ mb: 2 }} />
              {script.scenes?.map((scene:any,i:number) => (
                <Paper key={i} sx={{ p: 2, mb: 1, bgcolor: '#2A2A2A' }}>
                  <Box sx={{ display:'flex', justifyContent:'space-between', mb:1 }}>
                    <Chip label={`Scene ${scene.scene}: ${scene.type}`} color="primary" size="small" />
                    <Typography variant="caption">{scene.duration}s | {scene.emotion} | 🎵{scene.music_mood}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ mb: 1 }}><strong>Narration:</strong> {scene.narration}</Typography>
                  <Typography variant="body2" color="text.secondary"><strong>Image:</strong> {scene.image_prompt}</Typography>
                </Paper>
              ))}
              <Button variant="contained" onClick={() => navigate('/')} sx={{ mt: 2 }}>Create Video with Script</Button>
            </Card>
          ) : (
            <Card sx={{ p: 6, textAlign: 'center', minHeight: 400, display:'flex', flexDirection:'column', justifyContent:'center' }}>
              <AutoAwesomeIcon sx={{ fontSize: 60, color: '#666', mb: 2 }} />
              <Typography variant="h5">Your Script Appears Here</Typography>
              <Typography color="text.secondary">Enter topic and generate</Typography>
            </Card>
          )}
        </Box>
      </Box>
    </Box>
  );
}
