import { Cliente, Motocicleta, Servicio, estados } from '../models/index.js';
import { HttpError } from '../middlewares/index.js';

const recursos = {
  clientes: { modelo: Cliente, dependiente: Motocicleta, claveDependiente: 'cliente' },
  motocicletas: {
    modelo: Motocicleta, referencia: Cliente, claveReferencia: 'cliente',
    dependiente: Servicio, claveDependiente: 'motocicleta', populate: 'cliente'
  },
  servicios: {
    modelo: Servicio, referencia: Motocicleta, claveReferencia: 'motocicleta',
    populate: { path: 'motocicleta', populate: 'cliente' }
  }
};

function conRelaciones(query, recurso) {
  return recurso.populate ? query.populate(recurso.populate) : query;
}

async function validarReferencia(recurso, datos) {
  const id = datos[recurso.claveReferencia];
  if (id && !await recurso.referencia.exists({ _id: id })) {
    throw new HttpError(409, 'El registro relacionado no existe.');
  }
}

export async function listar(nombre, consulta) {
  const recurso = recursos[nombre];
  if (nombre !== 'servicios') {
    return { items: await conRelaciones(recurso.modelo.find().sort({ _id: -1 }), recurso) };
  }
  const { buscar, estado, tipoServicio, motocicleta, page, limit } = consulta;
  const filtro = {};
  if (buscar) {
    const literal = [...buscar].map(caracter => '\\^$.*+?()[]{}|'.includes(caracter) ? '\\' + caracter : caracter).join('');
    filtro.descripcion = { $regex: literal, $options: 'i' };
  }
  if (estado) filtro.estado = estado;
  if (tipoServicio) filtro.tipoServicio = tipoServicio;
  if (motocicleta) filtro.motocicleta = motocicleta;
  const [items, total] = await Promise.all([
    conRelaciones(Servicio.find(filtro).sort({ fecha: -1, _id: -1 }).skip((page - 1) * limit).limit(limit), recurso),
    Servicio.countDocuments(filtro)
  ]);
  return { items, total, page, limit, paginas: Math.max(1, Math.ceil(total / limit)) };
}

export async function obtener(nombre, id) {
  const recurso = recursos[nombre];
  const documento = await conRelaciones(recurso.modelo.findById(id), recurso);
  if (!documento) throw new HttpError(404, 'Registro no encontrado.');
  return documento;
}

export async function crear(nombre, datos) {
  const recurso = recursos[nombre];
  await validarReferencia(recurso, datos);
  const documento = await recurso.modelo.create(datos);
  return obtener(nombre, documento.id);
}

export async function editar(nombre, id, datos) {
  const recurso = recursos[nombre];
  const documento = await obtener(nombre, id);
  await validarReferencia(recurso, datos);
  documento.set(datos);
  await documento.save();
  return obtener(nombre, id);
}

export async function eliminar(nombre, id) {
  const recurso = recursos[nombre];
  const documento = await obtener(nombre, id);
  if (recurso.dependiente && await recurso.dependiente.exists({ [recurso.claveDependiente]: id })) {
    throw new HttpError(409, 'El registro está en uso y no se puede eliminar.');
  }
  await documento.deleteOne();
}

export async function avanzarEstado(id) {
  const servicio = await obtener('servicios', id);
  const estado = estados[estados.indexOf(servicio.estado) + 1];
  if (!estado) throw new HttpError(409, 'El servicio ya fue entregado.');
  const resultado = await Servicio.updateOne({ _id: id, estado: servicio.estado }, { estado });
  if (!resultado.modifiedCount) throw new HttpError(409, 'El estado cambió. Actualiza el detalle e inténtalo nuevamente.');
  return obtener('servicios', id);
}
