import { api, sesion } from './api.js';

export const registrar = valores => api('/auth/register', { method: 'POST', body: valores });
export const usuarioActivo = signal => api('/auth/me', { signal });

export async function iniciar(valores) {
  const { token, usuario } = await api('/auth/login', { method: 'POST', body: valores });
  sesion.guardar(token);
  return usuario;
}
