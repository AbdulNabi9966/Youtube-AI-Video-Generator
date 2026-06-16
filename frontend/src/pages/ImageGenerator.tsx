import { useState, useEffect } from 'react';
import { Box, Typography, Card, Button, TextField, Stack, Alert, CircularProgress, IconButton, Chip, Dialog, DialogContent } from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';
import DownloadIcon from '@mui/icons-material/Download';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from 'react-router-dom';
import { settingsAPI, imageAPI } from '../services/api';

const API = 'http://localhost:8000';

const imageModels = [
  { key: 'stability', name: 'Stability AI', icon: '⚡', color: 'primary' },
  { key: 'leonardo', name: 'Leonardo AI', icon: '🎯', color: 'secondary' },
  { key: 'huggingface', name: 'HuggingFace', icon: '🤗', color: 'info' },
  { key: 'free', name: 'Free Stock', icon: '📸', color: 'success' },
  { key: 'gradient', name: 'Gradient (Always Works)', icon: '🎨', color: 'default' },
];

const quickPrompts = [
  'Beautiful sunset over ocean, cinematic, golden hour, 4k',
  'Futuristic city skyline at night, neon lights, cyberpunk',
  'Peaceful forest with sunlight rays, magical atmosphere',
  'Abstract technology concept, blue and purple, modern',
  'Mountain landscape with snow peaks, dramatic sky',
  'Tropical beach paradise, crystal clear water, aerial view',
];

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [numImages, setNumImages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => { fetchKeys(); }, []);

  const fetchKeys = async () => {
    try { const res = await settingsAPI.getKeys(); setApiKeys(res.data || []); } catch (e) {}
  };

  const hasKey = (name: string) => apiKeys.some(k => k.service_name === name);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true); setError(''); setImages([]);
    try {
      const res = await imageAPI.generate({ prompt, num_images: numImages });
      setImages((res.data.images || []).map((img: string) => `${API}${img}`));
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
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}><ImageIcon sx={{ color: '#FF0000', mr: 1 }} />AI Image Generator</Typography>
          <Typography color="text.secondary">Generate images with multiple AI models</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card sx={{ p: 3, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField fullWidth label="Image Prompt" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe the image..." />
          <TextField label="Count" type="number" value={numImages} onChange={e => setNumImages(parseInt(e.target.value)||1)} sx={{ width: 100 }} />
          <Button variant="contained" onClick={handleGenerate} disabled={loading || !prompt.trim()}
            startIcon={loading ? <CircularProgress size={20} /> : <AutoAwesomeIcon />} sx={{ minWidth: 150 }}>
            {loading ? '...' : 'Generate'}
          </Button>
        </Stack>

        <Typography variant="subtitle2" sx={{ mt: 2 }}>Quick Prompts:</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
          {quickPrompts.map(p => (
            <Chip key={p} label={p.substring(0,40)+'...'} size="small" onClick={()=>setPrompt(p)} variant="outlined" sx={{cursor:'pointer'}} />
          ))}
        </Box>
      </Card>

      {/* Model Status */}
      <Card sx={{ p: 2, mb: 3, bgcolor: '#1A1A1A' }}>
        <Typography variant="subtitle2" gutterBottom>Image Generation Priority:</Typography>
        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
          {imageModels.map(m => (
            <Chip key={m.key} icon={<span>{m.icon}</span>} label={m.name} size="small"
              color={(hasKey(m.key) || m.key==='free' || m.key==='gradient') ? 'success' : 'default'}
              variant={(hasKey(m.key) || m.key==='free' || m.key==='gradient') ? 'filled' : 'outlined'} />
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display:'block' }}>
          Stability → Leonardo → HuggingFace → Free Stock → Gradient (Always Works)
        </Typography>
      </Card>

      {images.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {images.map((img, i) => (
            <Card key={i} sx={{ width: { xs:'100%', sm:'calc(50%-12px)', md:'calc(33%-16px)' }, overflow:'hidden' }}>
              <img src={img} alt={`Gen ${i+1}`} style={{ width:'100%', height:250, objectFit:'cover', cursor:'pointer' }} onClick={()=>setPreview(img)} />
              <Box sx={{ p:1.5, display:'flex', justifyContent:'space-between' }}>
                <Typography variant="body2">Image {i+1}</Typography>
                <Button size="small" startIcon={<DownloadIcon/>} href={img} download>Download</Button>
              </Box>
            </Card>
          ))}
        </Box>
      )}

      {!loading && images.length===0 && (
        <Card sx={{ p:6, textAlign:'center' }}><ImageIcon sx={{ fontSize:60, color:'#666', mb:2 }} /><Typography variant="h5">Images appear here</Typography></Card>
      )}

      <Dialog open={!!preview} onClose={()=>setPreview('')} maxWidth="lg">
        <DialogContent sx={{ p:0, position:'relative' }}>
          <IconButton onClick={()=>setPreview('')} sx={{ position:'absolute', top:8, right:8, bgcolor:'rgba(0,0,0,0.5)' }}><CloseIcon/></IconButton>
          {preview && <img src={preview} alt="Preview" style={{ width:'100%', maxHeight:'80vh', objectFit:'contain' }} />}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
