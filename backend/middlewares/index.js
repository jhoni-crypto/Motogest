import jwt from 'jsonwebtoken';
import { Usuario } from '../models/index.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function validar(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], { abortEarly: false });
    if (error) {
      throw new HttpError(400, 'Revisa los campos: ' + error.details.map(detail => detail.path.join('.') || 'datos').join(', '));
    }
    res.locals[source] = value;
    next();
  };
}

export async function autenticar(req, res, next) {
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Inicia sesión para continuar.');
  }
  const usuario = await Usuario.findById(payload.sub);
  if (!usuario) throw new HttpError(401, 'La sesión ya no está disponible.');
  res.locals.usuario = usuario;
  next();
}

export function manejarError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(409).json({ message: 'El correo ya está registrado.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'La solicitud supera el límite de 32 KB.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'El JSON enviado no es válido.' });
  if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'Ocurrió un error en el servidor.' });
}
