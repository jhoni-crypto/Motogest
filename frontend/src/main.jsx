import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { Detalle, Formulario, Listado } from './pages/Recursos.jsx';
import { iniciar, registrar, usuarioActivo } from './services/auth.js';
import { sesion } from './services/api.js';
import * as datosApi from './adapters/recursos.js';
import { Aviso, useDatos } from './components/datos.jsx';
import './styles.css';

function PanelTaller() {
  const cargar = useCallback(async signal => {
    const [clientes, motocicletas, servicios, pendientes] = await Promise.all([
      datosApi.listar('clientes', {}, signal),
      datosApi.listar('motocicletas', {}, signal),
      datosApi.listar('servicios', { page: 1, limit: 1 }, signal),
      datosApi.listar('servicios', { estado: 'Pendiente', page: 1, limit: 1 }, signal)
    ]);
    return {
      clientes: clientes.items.length,
      motocicletas: motocicletas.items.length,
      servicios: servicios.total,
      pendientes: pendientes.total
    };
  }, []);
  const { datos, error, cargando } = useDatos(cargar);

  return <section className="panel-taller">
    <header>
      <h1>Panel del taller</h1>
      <p>Resumen de los registros del taller.</p>
    </header>
    <Aviso error={error} cargando={cargando} />
    {datos && <div className="resumen" aria-label="Resumen del taller">
      <article className="tarjeta-resumen"><span>Clientes</span><strong>{datos.clientes}</strong></article>
      <article className="tarjeta-resumen"><span>Motocicletas</span><strong>{datos.motocicletas}</strong></article>
      <article className="tarjeta-resumen"><span>Servicios</span><strong>{datos.servicios}</strong></article>
      <article className="tarjeta-resumen"><span>Servicios pendientes</span><strong>{datos.pendientes}</strong></article>
    </div>}
    <nav className="acciones" aria-label="Accesos rápidos">
      <Link className="boton" to="/servicios">Ver servicios</Link>
      <Link className="boton" to="/clientes">Ver clientes</Link>
      <Link className="boton" to="/motocicletas">Ver motocicletas</Link>
    </nav>
  </section>;
}

function Acceso({ registro, onUsuario }) {
  const navegar = useNavigate();
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [mostrarContraseña, setMostrarContraseña] = useState(false);

  async function enviar(event) {
    event.preventDefault();
    const valores = Object.fromEntries(new FormData(event.currentTarget));
    setOcupado(true);
    setError('');
    try {
      if (registro) {
        await registrar(valores);
        navegar('/login');
      } else {
        onUsuario(await iniciar(valores));
        navegar('/', { replace: true });
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setOcupado(false);
    }
  }

  return <form className="panel acceso" onSubmit={enviar}>
    <h1>{registro ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
    <Aviso error={error} cargando={ocupado} />
    {registro && <label>Nombre<input name="nombre" autoComplete="name" maxLength={150} required /></label>}
    <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
    <label>Contraseña<input name="contraseña" type={mostrarContraseña ? 'text' : 'password'} autoComplete={registro ? 'new-password' : 'current-password'} minLength={8} maxLength={72}
      pattern={registro ? '(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+' : undefined}
      title={registro ? 'Incluye al menos una mayúscula, una minúscula y un número.' : undefined} required /></label>
    <button type="button" className="mostrar-clave" aria-pressed={mostrarContraseña} onClick={() => setMostrarContraseña(valor => !valor)}>
      {mostrarContraseña ? 'Ocultar contraseña' : 'Mostrar contraseña'}
    </button>
    {registro && <small className="ayuda">Mínimo 8 caracteres, con una mayúscula, una minúscula y un número.</small>}
    <button disabled={ocupado}>{registro ? 'Registrarme' : 'Entrar'}</button>
    <Link to={registro ? '/login' : '/registro'}>{registro ? 'Ya tengo cuenta' : 'Crear cuenta'}</Link>
  </form>;
}

function Privado({ usuario, cargando }) {
  if (cargando) return <Aviso cargando />;
  return usuario ? <Outlet /> : <Navigate to="/login" replace />;
}

function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(sesion.token()));
  const [error, setError] = useState('');
  const cerrar = useCallback(() => {
    sesion.cerrar();
    setUsuario(null);
  }, []);

  useEffect(() => {
    const control = new AbortController();
    window.addEventListener('motogest:sesion-vencida', cerrar);
    if (sesion.token()) {
      usuarioActivo(control.signal).then(setUsuario, error => {
        if (!control.signal.aborted && error.status !== 401) setError('No se pudo recuperar la sesión. Recarga la página o vuelve a iniciar sesión.');
      }).finally(() => { if (!control.signal.aborted) setCargando(false); });
    }
    return () => {
      window.removeEventListener('motogest:sesion-vencida', cerrar);
      control.abort();
    };
  }, [cerrar]);

  return <>
    <header className="barra">
      <Link className="marca" to="/">MotoGest</Link>
      {usuario && <nav aria-label="Principal">
        <NavLink to="/clientes">Clientes</NavLink>
        <NavLink to="/motocicletas">Motocicletas</NavLink>
        <NavLink to="/servicios">Servicios</NavLink>
        <NavLink to="/usuarios">{usuario.nombre}</NavLink>
        <button onClick={cerrar}>Cerrar sesión</button>
      </nav>}
    </header>
    <main>
      <Aviso error={error} />
      <Routes>
        <Route path="/login" element={usuario ? <Navigate to="/" replace /> : <Acceso key="login" onUsuario={value => { setError(''); setUsuario(value); }} />} />
        <Route path="/registro" element={<Acceso key="registro" registro />} />
        <Route element={<Privado usuario={usuario} cargando={cargando} />}>
          <Route index element={<PanelTaller />} />
          {['clientes', 'motocicletas', 'servicios', 'usuarios'].map(recurso => <Route key={recurso} path={recurso}>
            <Route index element={<Listado key={recurso} recurso={recurso} />} />
            {recurso !== 'usuarios' && <Route path="nuevo" element={<Formulario key={recurso + '/nuevo'} recurso={recurso} />} />}
            <Route path=":id" element={<Detalle key={recurso} recurso={recurso} onCerrar={cerrar} />} />
            <Route path=":id/editar" element={<Formulario key={recurso + '/editar'} recurso={recurso} onUsuario={setUsuario} />} />
          </Route>)}
        </Route>
        <Route path="*" element={<><h1>Página no encontrada</h1><Link to="/">Volver al inicio</Link></>} />
      </Routes>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
