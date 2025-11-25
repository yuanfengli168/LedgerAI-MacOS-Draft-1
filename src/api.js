// API wrappers targeting local backend on 127.0.0.1:8811
const BACKEND_BASE = 'http://127.0.0.1:8811';

async function analyze(formData) {
  const response = await fetch(`${BACKEND_BASE}/convert`, { method: 'POST', body: formData });
  if (!response.ok) throw new Error('分析请求失败');
  return await response.json();
}

async function convert(formData) {
  const response = await fetch(`${BACKEND_BASE}/convert`, { method: 'POST', body: formData });
  if (!response.ok) throw new Error('转换请求失败');
  const responseData = await response.json();
  console.log('Response:', responseData);
  return responseData;
}
