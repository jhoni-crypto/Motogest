import { Router } from 'express';
import * as controller from '../controllers/index.js';
import { autenticar, validar } from '../middlewares/index.js';
import { consulta, crear, cuerpoVacio, editar, login, parametrosId } from '../schemas/index.js';

export const routes = Router();
const validarId = validar(parametrosId, 'params');

routes.get('/salud', controller.salud);

routes.post('/auth/register', validar(crear('usuarios')), controller.registro);
routes.post('/auth/login', validar(login), controller.login);
routes.get('/auth/me', autenticar, controller.sesion);
routes.post('/usuarios', validar(crear('usuarios')), controller.registro);
routes.get('/usuarios', autenticar, controller.usuarios);
routes.get('/usuarios/:id', autenticar, validarId, controller.comprobarUsuario, controller.sesion);
routes.patch('/usuarios/:id', autenticar, validarId, controller.comprobarUsuario, validar(editar('usuarios')), controller.editarUsuario);
routes.delete('/usuarios/:id', autenticar, validarId, controller.comprobarUsuario, controller.borrarUsuario);

for (const nombre of ['clientes', 'motocicletas', 'servicios']) {
  const router = Router();
  const recurso = controller.controlador(nombre);
  router.use(autenticar);
  if (nombre === 'servicios') {
    router.get('/', validar(consulta, 'query'), recurso.listar);
    router.patch('/:id/estado', validarId, validar(cuerpoVacio), controller.estado);
  } else {
    router.get('/', recurso.listar);
  }
  router.get('/:id', validarId, recurso.obtener);
  router.post('/', validar(crear(nombre)), recurso.crear);
  router.patch('/:id', validarId, validar(editar(nombre)), recurso.editar);
  router.delete('/:id', validarId, recurso.eliminar);
  routes.use('/' + nombre, router);
}
