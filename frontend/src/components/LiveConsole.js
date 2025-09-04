import { useEffect, useState } from 'react';
import { Container, Typography, List, ListItem } from '@mui/material';
import { useParams } from 'react-router-dom';
import socket from '../socket';

function LiveConsole() {
  const { serverId } = useParams();
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    socket.emit('joinServer', serverId);
    socket.on('log', (log) => setLogs(prev => [...prev, log]));

    return () => socket.off('log');
  }, [serverId]);

  return (
    <Container>
      <Typography variant="h4">Live Console - Server {serverId}</Typography>
      <List>
        {logs.map((log, i) => <ListItem key={i}>{log}</ListItem>)}
      </List>
    </Container>
  );
}

export default LiveConsole;