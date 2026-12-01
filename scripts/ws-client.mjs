/**
 * Cliente de demostración para la extensión WebSocket (/courses) de CourseHub API.
 *
 * Uso:
 *   ACCESS_TOKEN="<tu_jwt>" node scripts/ws-client.mjs
 *   WS_URL="http://127.0.0.1:3000/courses" ACCESS_TOKEN="<tu_jwt>" node scripts/ws-client.mjs
 */

import { io } from 'socket.io-client';

const wsUrl = process.env.WS_URL ?? 'http://127.0.0.1:3000/courses';
const token = process.env.ACCESS_TOKEN?.trim();

console.log(`Conectando a ${wsUrl} (${token ? 'con JWT' : 'sin JWT'})...`);

const socket = io(wsUrl, {
  transports: ['websocket'],
  reconnection: false,
  auth: token ? { token } : undefined,
});

socket.on('connected', (payload) => {
  console.log('[WS connected]', JSON.stringify(payload));
  console.log('Esperando eventos "course.created"... (Ctrl+C para salir)');
});

socket.on('course.created', (payload) => {
  console.log('[WS course.created]', JSON.stringify(payload, null, 2));
});

socket.on('auth_error', (payload) => {
  console.error('[WS auth_error]', JSON.stringify(payload));
});

socket.on('connect_error', (err) => {
  console.error('[WS connect_error]', err.message);
  process.exit(1);
});

socket.on('disconnect', (reason) => {
  console.log(`[WS disconnect] reason=${reason}`);
});
