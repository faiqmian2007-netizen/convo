import { io } from 'socket.io-client';

const socket = io(process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5000', {
  autoConnect: false,
  transports: ['websocket', 'polling']
});

export default socket;