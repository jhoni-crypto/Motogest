import Joi from 'joi';
import { estados, tipos } from '../models/index.js';

export const id = Joi.string().hex().length(24);
export const parametrosId = Joi.object({ id: id.required() });
export const cuerpoVacio = Joi.object().max(0);
const texto = Joi.string().trim().max(150);
const correo = Joi.string().trim().email({ tlds: false }).lowercase().max(254);
const contraseña = Joi.string().min(8).max(72, 'utf8');
const contraseñaSegura = contraseña.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/).messages({
  'string.pattern.base': 'La contraseña debe incluir una mayúscula, una minúscula y un número.'
});

export const campos = {
  usuarios: { nombre: texto, correo, contraseña: contraseñaSegura },
  clientes: { nombre: texto, telefono: Joi.string().trim().pattern(/^[+0-9 ()-]{7,25}$/), correo },
  motocicletas: {
    marca: texto, modelo: texto, placas: texto, cliente: id,
    anio: Joi.number().integer().min(1900).max(new Date().getFullYear() + 1)
  },
  servicios: {
    motocicleta: id, descripcion: Joi.string().trim().max(500),
    tipoServicio: Joi.string().valid(...tipos), costo: Joi.number().min(0),
    fecha: Joi.date().iso()
  }
};

export const crear = nombre => Joi.object(campos[nombre]).options({ presence: 'required' });
export const editar = nombre => Joi.object(campos[nombre]).min(1).required();
// En el inicio de sesión solo se valida la longitud para permitir cuentas existentes.
export const login = Joi.object({ correo: correo.required(), contraseña: contraseña.required() }).required();
export const consulta = Joi.object({
  buscar: Joi.string().trim().max(100).allow(''), estado: Joi.string().valid(...estados),
  tipoServicio: Joi.string().valid(...tipos), motocicleta: id,
  page: Joi.number().integer().min(1).max(100000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});
