import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = (process.env.API_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');
const clave = randomUUID();
const credenciales = {
  correo: 'prueba-' + clave + '@motogest.example',
  contraseña: randomUUID() + 'Aa1'
};
const limpieza = [];
let token;

async function solicitar(metodo, ruta, esperado, body, sesion = token) {
  const headers = {};
  if (sesion) headers.Authorization = 'Bearer ' + sesion;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const respuesta = await fetch(base + ruta, {
    method: metodo, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(5000)
  });
  const datos = await respuesta.json();
  assert.equal(respuesta.status, esperado, metodo + ' ' + ruta + ': ' + (datos.message || respuesta.status));
  return datos;
}

async function crear(recurso, body) {
  const item = await solicitar('POST', '/' + recurso, 201, body);
  limpieza.push('/' + recurso + '/' + item._id);
  return item;
}

try {
  await solicitar('GET', '/salud', 200);
  const registro = { nombre: 'Prueba automática MotoGest', ...credenciales };
  const usuario = await solicitar('POST', '/auth/register', 201, registro);
  limpieza.push('/usuarios/' + usuario._id);
  ({ token } = await solicitar('POST', '/auth/login', 200, credenciales));
  await solicitar('POST', '/auth/register', 409, registro);
  const datosCliente = { nombre: 'Cliente de prueba', telefono: '5551234567', correo: credenciales.correo };
  await solicitar('POST', '/clientes', 401, datosCliente, null);
  const cliente = await crear('clientes', datosCliente);
  const moto = await crear('motocicletas', {
    marca: 'Honda', modelo: 'CB', anio: 2023, placas: 'TEST-' + clave, cliente: cliente._id
  });
  const servicio = await crear('servicios', {
    motocicleta: moto._id, descripcion: 'Servicio de prueba ' + clave,
    tipoServicio: 'Cambio de aceite', costo: 250, fecha: new Date().toISOString()
  });
  await solicitar('PATCH', '/servicios/' + servicio._id, 400, { costo: -1 });
  assert.equal((await solicitar('GET', '/servicios/' + servicio._id, 200)).costo, 250,
    'Un costo negativo no debe modificar el servicio.');
  const detalleMoto = await solicitar('GET', '/motocicletas/' + moto._id, 200);
  assert.equal(detalleMoto.cliente?._id, cliente._id, 'La moto debe incluir el cliente relacionado.');
  assert.equal(detalleMoto.cliente.nombre, cliente.nombre);

  const detalleServicio = await solicitar('GET', '/servicios/' + servicio._id, 200);
  assert.equal(detalleServicio.motocicleta?._id, moto._id, 'El servicio debe incluir la moto relacionada.');
  assert.equal(detalleServicio.motocicleta.placas, moto.placas);
  assert.equal(detalleServicio.motocicleta.cliente?._id, cliente._id, 'El servicio debe incluir el cliente de la moto.');

  const historial = await solicitar('GET', '/servicios?motocicleta=' + moto._id, 200);
  assert.equal(historial.items[0]._id, servicio._id);
  assert.equal(historial.items[0].motocicleta.cliente._id, cliente._id);
  assert.equal((await solicitar('PATCH', '/servicios/' + servicio._id + '/estado', 200, {})).estado, 'En reparación');
  await solicitar('DELETE', '/motocicletas/' + moto._id, 409);
  await solicitar('DELETE', '/clientes/' + cliente._id, 409);
} finally {
  for (const ruta of limpieza.reverse()) {
    try {
      await solicitar('DELETE', ruta, 200);
    } catch (error) {
      console.error('Limpieza de ' + ruta + ': ' + error.message);
      process.exitCode = 1;
    }
  }
}

if (!process.exitCode) console.log('API verificada: sesión, cliente, moto, servicio, costo, relaciones, historial e integridad.');
