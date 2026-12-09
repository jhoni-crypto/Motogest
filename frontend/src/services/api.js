const base = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
const tokenKey = 'motogest.token';

export const sesion = {
  token: () => localStorage.getItem(tokenKey),
  guardar: token => localStorage.setItem(tokenKey, token),
  cerrar: () => localStorage.removeItem(tokenKey)
};

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  const token = sesion.token();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, { method, headers, signal, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'No se pudo completar la solicitud.');
    error.status = response.status;
    if (response.status === 401 && token) {
      sesion.cerrar();
      window.dispatchEvent(new Event('motogest:sesion-vencida'));
    }
    throw error;
  }
  return data;
}
