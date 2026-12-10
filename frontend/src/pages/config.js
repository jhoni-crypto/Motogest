export const tipos = ['Mantenimiento preventivo', 'Reparación mecánica', 'Reparación eléctrica', 'Cambio de aceite', 'Sistema de frenos', 'Otros'];
export const estados = ['Pendiente', 'En reparación', 'Terminado', 'Entregado'];
export const configuracion = {
  clientes: { titulo: 'Clientes', singular: 'cliente', campos: [
    { key: 'nombre', label: 'Nombre' }, { key: 'telefono', label: 'Teléfono', type: 'tel', pattern: '[+0-9 \\(\\)\\-]{7,25}' },
    { key: 'correo', label: 'Correo', type: 'email' }
  ] },
  motocicletas: { titulo: 'Motocicletas', singular: 'motocicleta', campos: [
    { key: 'marca', label: 'Marca' }, { key: 'modelo', label: 'Modelo' },
    { key: 'anio', label: 'Año', type: 'number', min: 1900, max: new Date().getFullYear() + 1 },
    { key: 'placas', label: 'Placas' }, { key: 'cliente', label: 'Cliente', relacion: 'clientes' }
  ] },
  servicios: { titulo: 'Servicios', singular: 'servicio', campos: [
    { key: 'motocicleta', label: 'Motocicleta', relacion: 'motocicletas' },
    { key: 'descripcion', label: 'Descripción', maxLength: 500 },
    { key: 'tipoServicio', label: 'Tipo de servicio', opciones: tipos },
    { key: 'costo', label: 'Costo', type: 'number', min: 0, step: '0.01' },
    { key: 'fecha', label: 'Fecha', type: 'date' }
  ] },
  usuarios: { titulo: 'Mi cuenta', singular: 'cuenta', campos: [
    { key: 'nombre', label: 'Nombre' }, { key: 'correo', label: 'Correo', type: 'email' },
    { key: 'contraseña', label: 'Nueva contraseña', type: 'password', minLength: 8, maxLength: 72,
      pattern: '(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+',
      title: 'Incluye al menos una mayúscula, una minúscula y un número.', optional: true }
  ] }
};

export function nombreRegistro(item) {
  return item.nombre || item.descripcion || [item.marca, item.modelo, item.placas].join(' · ');
}
