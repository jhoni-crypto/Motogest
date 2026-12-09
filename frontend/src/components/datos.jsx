import { useEffect, useState } from 'react';

export function useDatos(cargar) {
  const [estado, setEstado] = useState({ cargando: true });
  useEffect(() => {
    const control = new AbortController();
    setEstado({ cargando: true });
    cargar(control.signal).then(
      datos => { if (!control.signal.aborted) setEstado({ datos }); },
      error => { if (!control.signal.aborted) setEstado({ error: error.message }); }
    );
    return () => control.abort();
  }, [cargar]);
  return estado;
}

export function Aviso({ error, cargando, vacio }) {
  if (error) return <p role="alert" className="error">{error}</p>;
  if (cargando) return <p role="status">Cargando…</p>;
  return vacio ? <p role="status">Sin resultados.</p> : null;
}
