import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Aviso, useDatos } from '../components/datos.jsx';
import * as datos from '../adapters/recursos.js';
import { configuracion, estados, nombreRegistro, tipos } from './config.js';

function Select({ label, opciones, value, onChange, requerido = false, inicial = 'Todos' }) {
  return <label>{label}
    <select value={value} onChange={onChange} required={requerido}>
      <option value="">{inicial}</option>
      {opciones.map(({ id, texto }) => <option key={id} value={id}>{texto}</option>)}
    </select>
  </label>;
}

const opcionesTexto = valores => valores.map(valor => ({ id: valor, texto: valor }));
const clasePorEstado = {
  Pendiente: 'pendiente',
  'En reparación': 'reparacion',
  Terminado: 'terminado',
  Entregado: 'entregado'
};

export function Listado({ recurso }) {
  const [query, setQuery] = useSearchParams();
  const [buscar, setBuscar] = useState(query.get('buscar') || '');
  const [estado, setEstado] = useState(query.get('estado') || '');
  const [tipo, setTipo] = useState(query.get('tipoServicio') || '');
  const cargar = useCallback(signal => datos.listar(recurso, Object.fromEntries(query), signal), [recurso, query]);
  const { datos: resultado, cargando, error } = useDatos(cargar);
  const config = configuracion[recurso];

  function filtrar(event) {
    event.preventDefault();
    const filtros = { buscar: buscar.trim(), estado, tipoServicio: tipo };
    if (query.has('motocicleta')) filtros.motocicleta = query.get('motocicleta');
    setQuery(Object.entries(filtros).filter(([, valor]) => valor));
  }

  function quitarFiltroDeMotocicleta() {
    const siguiente = new URLSearchParams(query);
    siguiente.delete('motocicleta');
    siguiente.delete('page');
    setQuery(siguiente);
  }

  function cambiarPagina(page) {
    const siguiente = new URLSearchParams(query);
    siguiente.set('page', page);
    setQuery(siguiente);
  }

  return <>
    <header className="encabezado"><h1>{config.titulo}</h1>
      {recurso !== 'usuarios' && <Link className="boton" to={'/' + recurso + '/nuevo'}>Agregar {config.singular}</Link>}
    </header>
    {recurso === 'servicios' && <form className="filtros" onSubmit={filtrar}>
      <label>Buscar por descripción<input value={buscar} maxLength={100} onChange={event => setBuscar(event.target.value)} /></label>
      <Select label="Estado" opciones={opcionesTexto(estados)} value={estado} onChange={event => setEstado(event.target.value)} />
      <Select label="Tipo" opciones={opcionesTexto(tipos)} value={tipo} onChange={event => setTipo(event.target.value)} />
      <button>Filtrar</button>
      {query.has('motocicleta') && <button type="button" onClick={quitarFiltroDeMotocicleta}>Ver todas las motos</button>}
    </form>}
    <Aviso cargando={cargando} error={error} vacio={resultado?.items.length === 0} />
    {resultado?.items.length > 0 && <ul className="registros">
      {resultado.items.map(item => <li key={item._id}>
        <Link to={'/' + recurso + '/' + item._id}>{nombreRegistro(item)}</Link>
        <span className={clasePorEstado[item.estado] ? 'estado estado-' + clasePorEstado[item.estado] : undefined}>
          {item.estado || item.correo || item.cliente?.nombre}
        </span>
      </li>)}
    </ul>}
    {resultado?.page && <nav className="paginacion" aria-label="Paginación">
      <button disabled={resultado.page <= 1} onClick={() => cambiarPagina(resultado.page - 1)}>Anterior</button>
      <span>Página {resultado.page} de {resultado.paginas} · {resultado.total} servicios</span>
      <button disabled={resultado.page >= resultado.paginas} onClick={() => cambiarPagina(resultado.page + 1)}>Siguiente</button>
    </nav>}
  </>;
}

function mostrar(valor, key) {
  if (key === 'fecha') return valor?.slice(0, 10);
  if (key === 'costo') return Number(valor).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  if (valor && typeof valor === 'object') return nombreRegistro(valor);
  return valor;
}

export function Detalle({ recurso, onCerrar }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const [actualizado, setActualizado] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const cargar = useCallback(signal => datos.detalle(recurso, id, signal), [recurso, id]);
  const { datos: obtenido, error, cargando } = useDatos(cargar);
  const item = actualizado || obtenido;

  async function ejecutar(accion) {
    setOcupado(true);
    setFallo('');
    try {
      await accion();
    } catch (error) {
      setFallo(error.message);
    } finally {
      setOcupado(false);
    }
  }

  function borrar() {
    if (!window.confirm('¿Quieres eliminar este registro?')) return;
    ejecutar(async () => {
      await datos.eliminar(recurso, id);
      if (recurso === 'usuarios') onCerrar();
      navegar(recurso === 'usuarios' ? '/login' : '/' + recurso);
    });
  }

  if (!item) return <Aviso cargando={cargando} error={error} />;
  const campos = configuracion[recurso].campos.filter(campo => campo.type !== 'password');
  return <article className="panel">
    <h1>{nombreRegistro(item)}</h1>
    <Aviso error={fallo} cargando={ocupado} />
    <dl>
      {campos.map(({ key, label }) => <div key={key}><dt>{label}</dt><dd>{mostrar(item[key], key)}</dd></div>)}
      {item.estado && <div><dt>Estado</dt><dd>{item.estado}</dd></div>}
      {item.motocicleta?.cliente && <div><dt>Cliente</dt><dd>{item.motocicleta.cliente.nombre}</dd></div>}
    </dl>
    <div className="acciones">
      <Link className="boton" to={'/' + recurso + '/' + id + '/editar'}>Editar</Link>
      {recurso === 'motocicletas' && <Link className="boton" to={'/servicios?motocicleta=' + id}>Historial de servicios</Link>}
      {item.estado && item.estado !== 'Entregado' && <button disabled={ocupado} onClick={() => ejecutar(async () => setActualizado(await datos.avanzar(id)))}>Avanzar estado</button>}
      <button className="peligro" disabled={ocupado} onClick={borrar}>Eliminar</button>
    </div>
  </article>;
}

function Campos({ campos, item, opciones, onGuardar, ocupado, error }) {
  const [mostrarContraseña, setMostrarContraseña] = useState(false);
  const [valores, setValores] = useState(() => Object.fromEntries(campos.map(({ key, type }) => {
    const valor = item?.[key];
    return [key, valor?._id || (type === 'date' ? valor?.slice(0, 10) : valor) || (valor === 0 ? 0 : '')];
  })));
  return <form className="panel" onSubmit={event => { event.preventDefault(); onGuardar(valores); }}>
    <Aviso error={error} cargando={ocupado} />
    {campos.map(({ key, label, opciones: valoresSelect, relacion, optional, ...atributos }) => {
      const onChange = event => setValores(previous => ({ ...previous, [key]: event.target.value }));
      if (relacion || valoresSelect) {
        const lista = relacion ? opciones : opcionesTexto(valoresSelect);
        return <Select key={key} label={label} opciones={lista} value={valores[key]} onChange={onChange} requerido inicial={lista.length ? 'Selecciona una opción' : 'Sin registros disponibles'} />;
      }
      return <label key={key}>{label}<input {...atributos}
        type={atributos.type === 'password' && mostrarContraseña ? 'text' : atributos.type}
        value={valores[key]} onChange={onChange} required={!optional} />
        {atributos.type === 'password' && <button type="button" className="mostrar-clave" aria-pressed={mostrarContraseña} onClick={() => setMostrarContraseña(valor => !valor)}>
          {mostrarContraseña ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        </button>}
        {atributos.type === 'password' && <small className="ayuda">Mínimo 8 caracteres, con una mayúscula, una minúscula y un número.</small>}
      </label>;
    })}
    <button disabled={ocupado || (campos.some(campo => campo.relacion) && !opciones.length)}>Guardar</button>
  </form>;
}

export function Formulario({ recurso, onUsuario }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const config = configuracion[recurso];
  const relacion = config.campos.find(campo => campo.relacion)?.relacion;
  const cargar = useCallback(async signal => {
    const [item, lista] = await Promise.all([
      id ? datos.detalle(recurso, id, signal) : null,
      relacion ? datos.listar(relacion, {}, signal) : { items: [] }
    ]);
    return { item, opciones: lista.items.map(registro => ({ id: registro._id, texto: nombreRegistro(registro) })) };
  }, [id, recurso, relacion]);
  const { datos: formulario, cargando, error } = useDatos(cargar);

  async function guardar(valores) {
    setOcupado(true);
    setFallo('');
    try {
      const item = await datos.guardar(recurso, id, valores);
      if (recurso === 'usuarios') onUsuario(item);
      navegar('/' + recurso + '/' + item._id);
    } catch (error) {
      setFallo(error.message);
    } finally {
      setOcupado(false);
    }
  }

  return <>
    <h1>{id ? 'Editar' : 'Agregar'} {config.singular}</h1>
    <Aviso cargando={cargando} error={error} />
    {formulario && <Campos campos={config.campos} {...formulario} onGuardar={guardar} ocupado={ocupado} error={fallo} />}
  </>;
}
