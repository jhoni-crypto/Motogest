import { api } from '../services/api.js';

export function listar(recurso, filtros = {}, signal) {
  const query = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor !== ''));
  return api('/' + recurso + '?' + query, { signal });
}

export function detalle(recurso, id, signal) {
  return api('/' + recurso + '/' + id, { signal });
}

export function guardar(recurso, id, valores) {
  const body = { ...valores };
  if (recurso === 'motocicletas') body.anio = Number(body.anio);
  if (recurso === 'servicios') body.costo = Number(body.costo);
  if (recurso === 'usuarios' && id && !body.contraseña) delete body.contraseña;
  return api('/' + recurso + (id ? '/' + id : ''), { method: id ? 'PATCH' : 'POST', body });
}

export function eliminar(recurso, id) {
  return api('/' + recurso + '/' + id, { method: 'DELETE' });
}

export function avanzar(id) {
  return api('/servicios/' + id + '/estado', { method: 'PATCH', body: {} });
}
