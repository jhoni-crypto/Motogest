import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const text = { type: String, required: true, trim: true };
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });

export const estados = ['Pendiente', 'En reparación', 'Terminado', 'Entregado'];
export const tipos = ['Mantenimiento preventivo', 'Reparación mecánica', 'Reparación eléctrica', 'Cambio de aceite', 'Sistema de frenos', 'Otros'];

export const Usuario = model('Usuario', new Schema({
  nombre: text,
  correo: { ...text, lowercase: true, unique: true },
  passwordHash: { ...text, select: false }
}, { timestamps: true }));

export const Cliente = model('Cliente', new Schema({
  nombre: text, telefono: text, correo: text
}, { timestamps: true }));

export const Motocicleta = model('Motocicleta', new Schema({
  marca: text, modelo: text, anio: { type: Number, required: true },
  placas: text, cliente: reference('Cliente')
}, { timestamps: true }));

export const Servicio = model('Servicio', new Schema({
  motocicleta: reference('Motocicleta'),
  descripcion: text,
  tipoServicio: { ...text, enum: tipos },
  costo: { type: Number, required: true, min: 0 },
  fecha: { type: Date, required: true },
  estado: { ...text, enum: estados, default: estados[0] }
}, { timestamps: true }));
