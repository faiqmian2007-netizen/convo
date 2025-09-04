import React, { useEffect, useState } from 'react';
import { 
  Container, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  CardActions,
  Grid, 
  Box, 
  Chip,
  Avatar,
  Paper,
  IconButton,
  Menu,
  MenuItem,
  Divider,
  Alert,
  Snackbar
} from '@mui/material';
import { 
  Add, 
  PlayArrow, 
  Stop, 
  Delete, 
  Visibility, 
  Refresh,
  AccountCircle,
  Logout,
  Business,
  Dashboard as DashboardIcon,
  Storage,
  Speed,
  Schedule,
  MoreVert
} from '@mui/icons-material';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import socket from '../socket';

function Dashboard() {
  const [servers, setServers] = useState([]);
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [anchorEl, setAnchorEl] = useState(null);
  const [notification, setNotification] = useState({ open: false, message: '', type: 'success' });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const [serversRes, profileRes] = await Promise.all([
          axios.get('/api/servers', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('/api/auth/profile', {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);
        
        setServers(serversRes.data);
        setProfile(profileRes.data.profile);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching data:', err);
        if (err.response?.status === 401) {
          localStorage.clear();
          navigate('/login');
        } else {
          setNotification({ open: true, message: 'Error loading dashboard data', type: 'error' });
          setLoading(false);
        }
      }
    };

    fetchData();

    // Socket setup
    if (!socket.connected) {
      socket.connect();
    }
    socket.emit('joinUser', localStorage.getItem('userId'));
    
    socket.on('notification', (data) => {
      setNotification({ open: true, message: data.message, type: 'success' });
    });

    socket.on('serverStatus', (data) => {
      setNotification({ 
        open: true, 
        message: `Server ${data.serverId}: ${data.message}`, 
        type: data.status === 'error' ? 'error' : 'success' 
      });
      // Refresh servers list
      fetchData();
    });

    return () => {
      socket.off('notification');
      socket.off('serverStatus');
    };
  }, [navigate]);

  const handleAction = async (id, action) => {
    try {
      const token = localStorage.getItem('token');
      
      if (action === 'delete') {
        await axios.delete(`/api/servers/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(`/api/servers/${id}/${action}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      // Refresh servers list
      const { data } = await axios.get('/api/servers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServers(data);
      
      setNotification({ 
        open: true, 
        message: `Server ${action} action completed successfully`, 
        type: 'success' 
      });
    } catch (err) {
      setNotification({ 
        open: true, 
        message: `Error ${action} server: ${err.response?.data?.message || err.message}`, 
        type: 'error' 
      });
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    socket.disconnect();
    navigate('/login');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return 'success';
      case 'stopped': return 'default';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Typography variant="h6">Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', background: '#f5f7fa' }}>
      {/* Top Navigation Bar */}
      <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
        <Container maxWidth="xl">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Business color="primary" sx={{ fontSize: 32 }} />
              <Typography variant="h5" fontWeight="bold" color="primary">
                Server Manager Pro
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="subtitle1" fontWeight="bold">{profile.name}</Typography>
                <Typography variant="body2" color="textSecondary">{profile.email}</Typography>
              </Box>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <AccountCircle />
              </Avatar>
              <IconButton 
                onClick={(e) => setAnchorEl(e.currentTarget)}
                sx={{ ml: 1 }}
              >
                <MoreVert />
              </IconButton>
              
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
              >
                <MenuItem onClick={handleLogout}>
                  <Logout sx={{ mr: 2 }} />
                  Logout
                </MenuItem>
              </Menu>
            </Box>
          </Box>
        </Container>
      </Paper>

      <Container maxWidth="xl">
        {/* Dashboard Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom>
            <DashboardIcon sx={{ mr: 2, verticalAlign: 'middle' }} />
            Your Messaging Servers
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Manage and monitor your Facebook messaging servers
          </Typography>
        </Box>

        {/* Quick Stats */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', color: 'white' }}>
                  <Storage sx={{ fontSize: 40, mr: 2 }} />
                  <Box>
                    <Typography variant="h4" fontWeight="bold">{servers.length}</Typography>
                    <Typography variant="body2">Total Servers</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(45deg, #4CAF50 30%, #8BC34A 90%)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', color: 'white' }}>
                  <PlayArrow sx={{ fontSize: 40, mr: 2 }} />
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {servers.filter(s => s.status === 'running').length}
                    </Typography>
                    <Typography variant="body2">Running</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(45deg, #FF9800 30%, #FFC107 90%)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', color: 'white' }}>
                  <Stop sx={{ fontSize: 40, mr: 2 }} />
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {servers.filter(s => s.status === 'stopped').length}
                    </Typography>
                    <Typography variant="body2">Stopped</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(45deg, #9C27B0 30%, #E91E63 90%)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', color: 'white' }}>
                  <Speed sx={{ fontSize: 40, mr: 2 }} />
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {servers.reduce((total, s) => total + (s.totalMessagesSent || 0), 0)}
                    </Typography>
                    <Typography variant="body2">Messages Sent</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Create Server Button */}
        <Box sx={{ mb: 3 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<Add />}
            onClick={() => navigate('/create-server')}
            sx={{
              py: 1.5,
              px: 3,
              background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
              boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)',
            }}
          >
            Create New Server
          </Button>
        </Box>

        {/* Servers Grid */}
        {servers.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No servers created yet
            </Typography>
            <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
              Create your first messaging server to get started
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/create-server')}
            >
              Create First Server
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {servers.map((server) => (
              <Grid item xs={12} md={6} lg={4} key={server.id}>
                <Card elevation={3} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                      <Typography variant="h6" fontWeight="bold">
                        {server.name || `Server ${server.id}`}
                      </Typography>
                      <Chip 
                        label={getStatusText(server.status)} 
                        color={getStatusColor(server.status)}
                        variant="filled"
                      />
                    </Box>
                    
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Group ID:</strong> {server.groupTID}
                    </Typography>
                    
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Speed:</strong> {server.speed} msgs/min
                    </Typography>
                    
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Messages:</strong> {server.messages?.length || 0} loaded
                    </Typography>
                    
                    {server.totalMessagesSent && (
                      <Typography variant="body2" color="textSecondary">
                        <strong>Sent:</strong> {server.totalMessagesSent} messages
                      </Typography>
                    )}
                    
                    {server.lastActivity && (
                      <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                        <Schedule sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                        {new Date(server.lastActivity).toLocaleString()}
                      </Typography>
                    )}
                  </CardContent>
                  
                  <Divider />
                  
                  <CardActions>
                    {server.status === 'stopped' ? (
                      <Button
                        startIcon={<PlayArrow />}
                        onClick={() => handleAction(server.id, 'start')}
                        color="success"
                        size="small"
                      >
                        Start
                      </Button>
                    ) : (
                      <Button
                        startIcon={<Stop />}
                        onClick={() => handleAction(server.id, 'stop')}
                        color="warning"
                        size="small"
                      >
                        Stop
                      </Button>
                    )}
                    
                    <Button
                      startIcon={<Refresh />}
                      onClick={() => handleAction(server.id, 'start')}
                      size="small"
                    >
                      Restart
                    </Button>
                    
                    <Button
                      startIcon={<Visibility />}
                      onClick={() => navigate(`/live-console/${server.id}`)}
                      size="small"
                    >
                      Console
                    </Button>
                    
                    <Button
                      startIcon={<Delete />}
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete ${server.name || `Server ${server.id}`}?`)) {
                          handleAction(server.id, 'delete');
                        }
                      }}
                      color="error"
                      size="small"
                    >
                      Delete
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>

      {/* Success/Error Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification({ ...notification, open: false })}
      >
        <Alert 
          onClose={() => setNotification({ ...notification, open: false })} 
          severity={notification.type}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default Dashboard;