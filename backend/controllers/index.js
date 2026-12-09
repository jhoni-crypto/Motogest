import * as recursos from '../services/recursos.js';
import * as auth from '../services/auth.js';
import { HttpError } from '../middlewares/index.js';

export const salud = (req, res) => res.json({ status: 'ok' });

export const registro = async (req, res) => res.status(201).json(await auth.registrar(res.locals.body));
export const login = async (req, res) => res.json(await auth.iniciarSesion(res.locals.body));
export const sesion = (req, res) => res.json(auth.perfil(res.locals.usuario));
export const usuarios = (req, res) => res.json({ items: [auth.perfil(res.locals.usuario)] });

export function comprobarUsuario(req, res, next) {
  if (res.locals.usuario.id !== req.params.id) throw new HttpError(404, 'Usuario no encontrado.');
  next();
}

export const editarUsuario = async (req, res) => res.json(await auth.actualizarPerfil(res.locals.usuario, res.locals.body));
export async function borrarUsuario(req, res) {
  await auth.eliminarCuenta(res.locals.usuario);
  res.json({ message: 'Cuenta eliminada.' });
}

export function controlador(nombre) {
  return {
    listar: async (req, res) => res.json(await recursos.listar(nombre, res.locals.query)),
    obtener: async (req, res) => res.json(await recursos.obtener(nombre, req.params.id)),
    crear: async (req, res) => res.status(201).json(await recursos.crear(nombre, res.locals.body)),
    editar: async (req, res) => res.json(await recursos.editar(nombre, req.params.id, res.locals.body)),
    eliminar: async (req, res) => {
      await recursos.eliminar(nombre, req.params.id);
      res.json({ message: 'Registro eliminado.' });
    }
  };
}

export const estado = async (req, res) => res.json(await recursos.avanzarEstado(req.params.id));
