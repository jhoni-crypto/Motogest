import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Usuario } from '../models/index.js';
import { HttpError } from '../middlewares/index.js';

export function perfil(usuario) {
  return { _id: usuario.id, nombre: usuario.nombre, correo: usuario.correo };
}

export async function registrar({ nombre, correo, contraseña }) {
  const passwordHash = await bcrypt.hash(contraseña, 10);
  return perfil(await Usuario.create({ nombre, correo, passwordHash }));
}

export async function iniciarSesion({ correo, contraseña }) {
  const usuario = await Usuario.findOne({ correo }).select('+passwordHash');
  if (!usuario || !await bcrypt.compare(contraseña, usuario.passwordHash)) {
    throw new HttpError(401, 'Correo o contraseña incorrectos.');
  }
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: usuario.id, expiresIn: '8h' });
  return { token, usuario: perfil(usuario) };
}

export async function eliminarCuenta(usuario) {
  await usuario.deleteOne();
}

export async function actualizarPerfil(usuario, { contraseña, ...campos }) {
  Object.assign(usuario, campos);
  if (contraseña !== undefined) usuario.passwordHash = await bcrypt.hash(contraseña, 10);
  await usuario.save();
  return perfil(usuario);
}
