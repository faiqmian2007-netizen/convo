import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  Container,
  Avatar,
  InputAdornment,
  IconButton,
  Divider,
  Card,
  CardContent
} from '@mui/material';
import { 
  LockOutlined, 
  Visibility, 
  VisibilityOff,
  Email,
  Login as LoginIcon,
  Business,
  Security,
  Speed
} from '@mui/icons-material';
import axios from 'axios';
import socket from '../socket';

function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/auth/login', formData);
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('userId', response.data.user.id);
      localStorage.setItem('userEmail', response.data.user.email);
      localStorage.setItem('userName', response.data.user.name);
      
      // Connect socket
      socket.connect();
      socket.emit('joinUser', response.data.user.id);
      
      navigate('/dashboard');
    } catch (error) {
      setError(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      py: 4
    }}>
      <Container component="main" maxWidth="lg">
        <Box sx={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {/* Left Side - Login Form */}
          <Box sx={{ flex: 1, maxWidth: 500 }}>
            <Paper elevation={10} sx={{ 
              p: 4, 
              borderRadius: 3,
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)'
            }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
                <Avatar sx={{ m: 1, bgcolor: 'primary.main', width: 60, height: 60 }}>
                  <Business sx={{ fontSize: 30 }} />
                </Avatar>
                <Typography component="h1" variant="h4" fontWeight="bold" color="primary">
                  Server Manager Pro
                </Typography>
                <Typography variant="h6" color="textSecondary" textAlign="center">
                  Professional Web-Based Server Management Platform
                </Typography>
              </Box>

              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="email"
                  label="Email Address"
                  name="email"
                  autoComplete="email"
                  autoFocus
                  value={formData.email}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Email color="primary" />
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mb: 2 }}
                />
                
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  name="password"
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mb: 3 }}
                />
                
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={loading}
                  startIcon={<LoginIcon />}
                  sx={{ 
                    mb: 2, 
                    py: 1.5,
                    background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
                    boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)',
                  }}
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </Button>
                
                <Divider sx={{ my: 2 }}>
                  <Typography variant="body2" color="textSecondary">
                    New to Server Manager?
                  </Typography>
                </Divider>
                
                <Box textAlign="center">
                  <Button
                    component={Link}
                    to="/register"
                    variant="outlined"
                    size="large"
                    sx={{ px: 4 }}
                  >
                    Create Account
                  </Button>
                </Box>
              </Box>
            </Paper>
          </Box>

          {/* Right Side - Features */}
          <Box sx={{ flex: 1, color: 'white', pl: 4 }}>
            <Typography variant="h3" fontWeight="bold" mb={3}>
              Scale Your Operations
            </Typography>
            <Typography variant="h6" mb={4} sx={{ opacity: 0.9 }}>
              Manage thousands of messaging servers with enterprise-grade reliability
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Card sx={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)' }}>
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Security sx={{ fontSize: 40, color: '#4CAF50' }} />
                  <Box>
                    <Typography variant="h6" color="white" fontWeight="bold">
                      Enterprise Security
                    </Typography>
                    <Typography color="rgba(255,255,255,0.8)">
                      Bank-level encryption for all your credentials and data
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              <Card sx={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)' }}>
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Speed sx={{ fontSize: 40, color: '#FF9800' }} />
                  <Box>
                    <Typography variant="h6" color="white" fontWeight="bold">
                      High Performance
                    </Typography>
                    <Typography color="rgba(255,255,255,0.8)">
                      Handle 10,000+ concurrent users without breaking a sweat
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              <Card sx={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)' }}>
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Business sx={{ fontSize: 40, color: '#2196F3' }} />
                  <Box>
                    <Typography variant="h6" color="white" fontWeight="bold">
                      Professional Interface
                    </Typography>
                    <Typography color="rgba(255,255,255,0.8)">
                      Modern, intuitive dashboard built for power users
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

export default Login;