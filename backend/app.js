import express from 'express';
import cors from 'cors';
import { connect } from './config/database.js';
import { Usuario } from './models/index.js';
import { routes } from './routes/index.js';
import { HttpError, manejarError } from './middlewares/index.js';

if (!process.env.JWT_SECRET) throw new Error('Configura JWT_SECRET.');
await connect();
await Usuario.init();

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));
app.get('/api/v1/salud', (req, res) => res.json({ status: 'ok' }));
app.use('/api/v1', routes);
app.use(() => { throw new HttpError(404, 'Ruta no encontrada.'); });
app.use(manejarError);
const port = process.env.PORT || 3000;
app.listen(port, () => console.log('MotoGest API en el puerto ' + port));
