import mongoose from 'mongoose';
import { connect } from '../config/database.js';
import { Cliente, Motocicleta, Servicio, estados, tipos } from '../models/index.js';

await connect();
try {
  const nombres = ['Andrea López', 'Carlos Pérez', 'Diana Ruiz'];
  for (const [indice, nombre] of nombres.entries()) {
    const correo = 'demo' + (indice + 1) + '@motogest.example';
    const cliente = await Cliente.findOneAndUpdate({ correo }, {
      $setOnInsert: { nombre, telefono: '555000000' + indice }
    }, { upsert: true, returnDocument: 'after' });
    const placas = 'DEMO-' + (indice + 1);
    const moto = await Motocicleta.findOneAndUpdate({ placas, cliente: cliente._id }, {
      $setOnInsert: { marca: ['Honda', 'Yamaha', 'Suzuki'][indice], modelo: ['CB 190R', 'FZ 150', 'Gixxer'][indice], anio: 2022 + indice }
    }, { upsert: true, returnDocument: 'after' });
    for (let numero = 0; numero < 5; numero++) {
      const tipoServicio = tipos[(indice + numero) % tipos.length];
      const descripcion = 'Demo ' + (numero + 1) + ' · ' + tipoServicio;
      await Servicio.updateOne({ motocicleta: moto._id, descripcion }, {
        $setOnInsert: { tipoServicio, estado: estados[numero % estados.length], costo: 250 + numero * 175, fecha: new Date(Date.UTC(2026, 11, 1 + numero)) }
      }, { upsert: true });
    }
  }
  console.log('Datos de ejemplo disponibles: 3 clientes, 3 motos y 15 servicios.');
} finally {
  await mongoose.disconnect();
}
