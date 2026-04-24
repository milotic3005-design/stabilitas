import axios from 'axios';

// In production (Vercel) the client is served same-origin as the /api functions,
// so baseURL '' yields relative requests. In dev CRA's "proxy" field forwards
// to the Express server on :3001.
const API_BASE =
  process.env.REACT_APP_API_BASE ??
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001');

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const data = err.response?.data;
    const message =
      data?.error ||
      (Array.isArray(data?.errors) && data.errors[0]?.msg) ||
      err.message ||
      'Network error';
    return Promise.reject(new Error(message));
  }
);

export async function searchDrugs(query) {
  if (!query || !query.trim()) return [];
  const { data } = await api.get('/api/drugs/search', { params: { q: query.trim() } });
  return data;
}

export async function getDrug(id) {
  const { data } = await api.get(`/api/drugs/${id}`);
  return data;
}

export async function checkCompatibility(drugs, temperature) {
  const payload = {
    drugs: drugs.map((d) => ({
      drugId: d.id,
      concentration: Number(d.concentration),
      diluent: d.diluent,
      unit: d.unit || 'mg/mL',
    })),
    temperature,
  };
  const { data } = await api.post('/api/compatibility/check', payload);
  return data;
}

export async function getFlushSequence(drugIds) {
  const { data } = await api.post('/api/compatibility/flush-sequence', { drugIds });
  return data;
}

export async function getQueryHistory(limit = 20) {
  const { data } = await api.get('/api/queries/history', { params: { limit } });
  return data;
}

export async function logQuery({ drugs_queried, result_summary, queried_by }) {
  const { data } = await api.post('/api/queries/log', {
    drugs_queried,
    result_summary,
    queried_by,
  });
  return data;
}

export default api;
