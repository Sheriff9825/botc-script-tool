import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Checkbox, FormControlLabel, Paper, Slider, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { Download, RestartAlt, Upload } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const ASSET_PATH = '/token-generator/';
const TOKEN_SIZE = 1024;
const leaves = [
  ['Left Leaf', 'Linke_Blatt.png'], ['Right Leaf', 'Rechtes_Blatt.png'],
  ['1 Leaf at top', '1_Blatt_oben.png'], ['2 Leaf at top', '2_Blatt_oben.png'],
  ['3 Leaf at top', '3_Blatt_oben.png'], ['4 Leaf at top', '4_Blatt_oben.png'],
  ['5 Leaf at top', '5_Blatt_oben.png'], ['6 Leaf at top', '6_Blatt_oben.png'],
  ['Orange Flower', 'orangenes_Blatt.png'],
] as const;

type Settings = { x: number; y: number; scale: number };

const loadImage = (source: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = source;
});

function curvedText(ctx: CanvasRenderingContext2D, text: string, radius: number, color: string, font: string) {
  const letters = text.trim().split('');
  if (!letters.length) return;
  ctx.save();
  ctx.font = font;
  const spacing = 5;
  const widths = letters.map(letter => ctx.measureText(letter).width + spacing);
  const totalAngle = widths.reduce((sum, width) => sum + width, 0) / (2 * Math.PI * radius) * Math.PI * 2;
  // Pillow uses an upward-facing y axis for this calculation. Canvas uses a
  // downward-facing y axis, so mirror the arc to match the original tool's
  // lower semicircle.
  let angle = Math.PI * 1.5 - totalAngle / 2;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  widths.forEach((width, index) => {
    const charAngle = angle + width / radius / 2;
    const x = TOKEN_SIZE / 2 + radius * Math.cos(charAngle);
    const y = TOKEN_SIZE / 2 - radius * Math.sin(charAngle);
    // Canvas and Pillow rotate in opposite visual directions because of the
    // browser canvas coordinate system. Mirror the tangent rotation as well.
    ctx.save(); ctx.translate(x, y); ctx.rotate(-(charAngle + Math.PI / 2)); ctx.fillText(letters[index], 0, 0); ctx.restore();
    angle += width / radius;
  });
  ctx.restore();
}

export default function TokenGenerator() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState(0);
  const [icon, setIcon] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>({ x: 0, y: 0, scale: 1 });
  const [name, setName] = useState('');
  const [reminderName, setReminderName] = useState('');
  const [ability, setAbility] = useState('');
  const [enabledLeaves, setEnabledLeaves] = useState<string[]>([]);

  const render = useCallback(async () => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const reminder = tab === 1;
    const background = await loadImage(`${ASSET_PATH}${reminder ? 'Reminder_Background.png' : '00_Finished_Token_emty_QU.png'}`);
    ctx.clearRect(0, 0, TOKEN_SIZE, TOKEN_SIZE);
    ctx.drawImage(background, 0, 0, TOKEN_SIZE, TOKEN_SIZE);
    if (icon) {
      const iconImage = await loadImage(icon);
      const maxSize = 605 * settings.scale;
      const ratio = Math.min(maxSize / iconImage.width, maxSize / iconImage.height);
      const width = iconImage.width * ratio, height = iconImage.height * ratio;
      ctx.drawImage(iconImage, TOKEN_SIZE / 2 - width / 2 + settings.x, TOKEN_SIZE / 2 - height / 2 + settings.y, width, height);
    }
    if (!reminder) {
      ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = '54px GaramondToken, Garamond, serif';
      ability.split('\n').slice(0, 6).forEach((line, index) => ctx.fillText(line, TOKEN_SIZE / 2, 133 + index * 54));
    }
    curvedText(ctx, reminder ? reminderName : name, reminder ? 358 : 399, reminder ? '#fff' : '#000', `${reminder ? 79 : 50}px CinzelToken, serif`);
    if (!reminder) {
      const positions: Record<string, [number, number]> = {
        'Linke_Blatt.png': [-91, 0], 'Rechtes_Blatt.png': [76, 0], '1_Blatt_oben.png': [0, -74], '2_Blatt_oben.png': [0, -74],
        '3_Blatt_oben.png': [-11, -74], '4_Blatt_oben.png': [-6, -74], '5_Blatt_oben.png': [-6, -76], '6_Blatt_oben.png': [-6, -76], 'orangenes_Blatt.png': [72, 40],
      };
      for (const file of enabledLeaves) {
        const overlay = await loadImage(`${ASSET_PATH}${file}`);
        const scale = TOKEN_SIZE / 910; const stretch = ['3_Blatt_oben.png', '4_Blatt_oben.png', '5_Blatt_oben.png', '6_Blatt_oben.png'].includes(file) ? 1.1 : 1;
        const width = overlay.width * scale * stretch, height = overlay.height * scale;
        const [x, y] = positions[file]; ctx.drawImage(overlay, (TOKEN_SIZE - width) / 2 + x * scale, (TOKEN_SIZE - height) / 2 + y * scale, width, height);
      }
    }
  }, [ability, enabledLeaves, icon, name, reminderName, settings, tab]);

  useEffect(() => { document.fonts.ready.then(render); }, [render]);
  const updateSetting = (key: keyof Settings, value: number) => setSettings(previous => ({ ...previous, [key]: value }));
  const reset = () => setSettings({ x: 0, y: 0, scale: 1 });
  const download = () => { const canvas = canvasRef.current; if (!canvas) return; const link = document.createElement('a'); link.download = `${(tab ? reminderName : name).trim() || 'token'}.png`; link.href = canvas.toDataURL('image/png'); link.click(); };

  return <Box sx={{ minHeight: '100vh', bgcolor: '#1d1d1d', p: { xs: 1.5, md: 3 } }}>
    <style>{"@font-face{font-family:CinzelToken;src:url('/token-generator/CinzelDecorative-Bold.ttf')}@font-face{font-family:GaramondToken;src:url('/token-generator/Garamond.ttf')}"}</style>
    <Box sx={{ maxWidth: 1520, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2 }}>
        <Button variant="contained" onClick={() => navigate('/')} sx={{ minHeight: 52, minWidth: { sm: 330 }, fontSize: '1.05rem', bgcolor: '#4b5563' }}>Blood on the Clocktower Script Generator</Button>
        <Button variant="contained" disabled sx={{ minHeight: 52, minWidth: { sm: 330 }, fontSize: '1.05rem', bgcolor: '#8d6e63 !important', color: '#fff !important' }}>Token Generator</Button>
      </Stack>
      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} alignItems="stretch">
        <Paper sx={{ width: { lg: 330 }, flexShrink: 0, bgcolor: '#292929', color: '#fff', p: 2 }}>
          <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="fullWidth" textColor="inherit" indicatorColor="secondary"><Tab label="Token" /><Tab label="Reminder" /></Tabs>
          <Stack spacing={1.5} sx={{ mt: 2 }}>
            <input ref={fileRef} type="file" accept="image/png" hidden onChange={event => { const file = event.target.files?.[0]; if (file) setIcon(URL.createObjectURL(file)); }} />
            <Button variant="contained" startIcon={<Upload />} onClick={() => fileRef.current?.click()}>Icon wählen</Button>
            <Typography>Icon X Offset</Typography><Slider value={settings.x} min={tab ? -50 : -84} max={tab ? 50 : 84} onChange={(_, value) => updateSetting('x', value as number)} />
            <Typography>Icon Y Offset</Typography><Slider value={settings.y} min={tab ? -50 : -168} max={tab ? 50 : 168} onChange={(_, value) => updateSetting('y', value as number)} />
            <Typography>Icon Size</Typography><Slider value={settings.scale} min={0.7} max={1.3} step={0.015} onChange={(_, value) => updateSetting('scale', value as number)} />
            <Button variant="outlined" color="inherit" startIcon={<RestartAlt />} onClick={reset}>Reset Icon</Button>
            <TextField label="Name" value={tab ? reminderName : name} onChange={event => tab ? setReminderName(event.target.value) : setName(event.target.value)} fullWidth InputLabelProps={{ sx: { color: '#ddd' } }} sx={{ input: { color: '#fff' }, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#777' } }} />
            {!tab && <><TextField label="Ability" value={ability} onChange={event => setAbility(event.target.value)} multiline minRows={5} fullWidth InputLabelProps={{ sx: { color: '#ddd' } }} sx={{ textarea: { color: '#fff' }, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#777' } }} />
              <Box>{leaves.map(([label, file]) => <FormControlLabel key={file} control={<Checkbox checked={enabledLeaves.includes(file)} onChange={() => setEnabledLeaves(items => items.includes(file) ? items.filter(item => item !== file) : [...items, file])} sx={{ color: '#bbb', '&.Mui-checked': { color: '#d8a443' } }} />} label={label} />)}</Box></>}
            <Button variant="contained" color="success" startIcon={<Download />} onClick={download}>PNG speichern</Button>
          </Stack>
        </Paper>
        <Paper sx={{ flex: 1, minWidth: 0, display: 'grid', placeItems: 'center', bgcolor: '#292929', p: { xs: 1, md: 3 }, overflow: 'hidden' }}>
          <canvas ref={canvasRef} width={TOKEN_SIZE} height={TOKEN_SIZE} style={{ display: 'block', width: 'min(100%, 900px)', height: 'auto' }} />
        </Paper>
      </Stack>
    </Box>
  </Box>;
}
