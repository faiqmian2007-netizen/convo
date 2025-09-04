import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  Container,
  Card,
  CardContent,
  InputAdornment,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  Grid,
  Divider,
  Chip
} from '@mui/material';
import {
  ArrowBack,
  CloudUpload,
  Facebook,
  Speed,
  Business,
  Group,
  Description,
  PlayArrow,
  Info
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import axios from 'axios';

const VisuallyHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  bottom: 0,
  left: 0,
  whiteSpace: 'nowrap',
  width: 1,
});

const steps = ['Server Details', 'Facebook Setup', 'Message Configuration', 'Launch Settings'];

function CreateServer() {
  const [formData, setFormData] = useState({
    serverName: '',
    cookie: '',
    groupTID: '',
    speed: 10,
    messageFile: null
  });
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.name.endsWith('.txt')) {
        setError('Please select a .txt file');
        return;
      }
      setFormData({ ...formData, messageFile: file });
      setFileName(file.name);
      setError('');
    }
  };

  const validateStep = (step) => {
    switch (step) {
      case 0:
        if (!formData.serverName.trim()) {
          setError('Server name is required');
          return false;
        }
        break;
      case 1:
        if (!formData.cookie.trim()) {
          setError('Facebook cookie is required');
          return false;
        }
        if (!formData.groupTID.trim()) {
          setError('Group TID is required');
          return false;
        }
        try {
          JSON.parse(formData.cookie);
        } catch {
          setError('Invalid Facebook cookie format. Must be valid JSON.');
          return false;
        }
        break;
      case 2:
        if (!formData.messageFile) {
          setError('Message file is required');
          return false;
        }
        break;
      case 3:
        if (!formData.speed || formData.speed < 1 || formData.speed > 100) {
          setError('Speed must be between 1 and 100 messages per minute');
          return false;
        }
        break;
      default:
        break;
    }
    setError('');
    return true;
  };

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
    setError('');
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    
    setLoading(true);
    setError('');

    try {
      const submitData = new FormData();
      submitData.append('serverName', formData.serverName);
      submitData.append('cookie', formData.cookie);
      submitData.append('groupTID', formData.groupTID);
      submitData.append('messageFile', formData.messageFile);
      submitData.append('speed', formData.speed);

      const response = await axios.post('/api/servers', submitData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        }
      });
      
      setSuccess(`Server "${formData.serverName}" created successfully!`);
      
      // Show success for 2 seconds then redirect
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
      
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to create server');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Card elevation={3}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Business sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                  Server Details
                </Typography>
                <Typography variant="body1" color="textSecondary">
                  Give your messaging server a unique name
                </Typography>
              </Box>
              
              <TextField
                fullWidth
                label="Server Name"
                name="serverName"
                value={formData.serverName}
                onChange={handleChange}
                placeholder="e.g., Marketing Campaign Server"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Business color="primary" />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 2 }}
              />
              
              <Alert severity="info" sx={{ mt: 2 }}>
                Choose a descriptive name to easily identify this server in your dashboard.
              </Alert>
            </CardContent>
          </Card>
        );

      case 1:
        return (
          <Card elevation={3}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Facebook sx={{ fontSize: 60, color: '#1877F2', mb: 2 }} />
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                  Facebook Configuration
                </Typography>
                <Typography variant="body1" color="textSecondary">
                  Connect your Facebook account and target group
                </Typography>
              </Box>
              
              <TextField
                fullWidth
                label="Facebook Cookie (JSON)"
                name="cookie"
                value={formData.cookie}
                onChange={handleChange}
                multiline
                rows={6}
                placeholder='[{"key":"c_user","value":"...","domain":".facebook.com"}]'
                sx={{ mb: 3 }}
              />
              
              <TextField
                fullWidth
                label="Group TID"
                name="groupTID"
                value={formData.groupTID}
                onChange={handleChange}
                placeholder="e.g., 123456789"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Group color="primary" />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 2 }}
              />
              
              <Alert severity="warning" sx={{ mt: 2 }}>
                <strong>Security Note:</strong> Your Facebook cookie will be encrypted and stored securely.
                Never share your cookie with anyone else.
              </Alert>
            </CardContent>
          </Card>
        );

      case 2:
        return (
          <Card elevation={3}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Description sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                  Message Configuration
                </Typography>
                <Typography variant="body1" color="textSecondary">
                  Upload your message file with content to send
                </Typography>
              </Box>
              
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CloudUpload />}
                  size="large"
                  sx={{ py: 2, px: 4 }}
                >
                  Choose Message File (.txt)
                  <VisuallyHiddenInput
                    type="file"
                    accept=".txt"
                    onChange={handleFileChange}
                  />
                </Button>
                
                {fileName && (
                  <Box sx={{ mt: 2 }}>
                    <Chip 
                      label={fileName} 
                      color="primary" 
                      variant="outlined"
                      icon={<Description />}
                    />
                  </Box>
                )}
              </Box>
              
              <Alert severity="info">
                <strong>Message File Format:</strong><br/>
                • Upload a .txt file<br/>
                • One message per line<br/>
                • Messages will be sent in sequence<br/>
                • File will be processed and validated
              </Alert>
            </CardContent>
          </Card>
        );

      case 3:
        return (
          <Card elevation={3}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Speed sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                  Launch Settings
                </Typography>
                <Typography variant="body1" color="textSecondary">
                  Configure message sending speed and review settings
                </Typography>
              </Box>
              
              <TextField
                fullWidth
                label="Sending Speed (messages per minute)"
                name="speed"
                type="number"
                value={formData.speed}
                onChange={handleChange}
                inputProps={{ min: 1, max: 100 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Speed color="primary" />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 3 }}
              />
              
              <Divider sx={{ my: 3 }} />
              
              <Typography variant="h6" gutterBottom>
                Configuration Summary:
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="textSecondary">Server Name:</Typography>
                  <Typography variant="body1" fontWeight="bold">{formData.serverName}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="textSecondary">Group TID:</Typography>
                  <Typography variant="body1" fontWeight="bold">{formData.groupTID}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="textSecondary">Message File:</Typography>
                  <Typography variant="body1" fontWeight="bold">{fileName}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="textSecondary">Speed:</Typography>
                  <Typography variant="body1" fontWeight="bold">{formData.speed} msgs/min</Typography>
                </Grid>
              </Grid>
              
              <Alert severity="success" sx={{ mt: 3 }}>
                All settings configured! Click "Create Server" to launch your messaging server.
              </Alert>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      py: 4
    }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton onClick={() => navigate('/dashboard')}>
              <ArrowBack />
            </IconButton>
            <Box>
              <Typography variant="h4" fontWeight="bold" color="primary">
                Create New Server
              </Typography>
              <Typography variant="body1" color="textSecondary">
                Set up a professional messaging server for Facebook groups
              </Typography>
            </Box>
          </Box>
        </Paper>

        {/* Success Message */}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {success}
          </Alert>
        )}

        {/* Error Message */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Stepper */}
        <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Paper>

        {/* Step Content */}
        <Box sx={{ mb: 4 }}>
          {renderStepContent(activeStep)}
        </Box>

        {/* Navigation Buttons */}
        <Paper elevation={3} sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
              variant="outlined"
              size="large"
            >
              Back
            </Button>
            
            {activeStep === steps.length - 1 ? (
              <Button
                onClick={handleSubmit}
                variant="contained"
                size="large"
                disabled={loading}
                startIcon={<PlayArrow />}
                sx={{
                  background: 'linear-gradient(45deg, #4CAF50 30%, #8BC34A 90%)',
                  boxShadow: '0 3px 5px 2px rgba(76, 175, 80, .3)',
                }}
              >
                {loading ? 'Creating Server...' : 'Create Server'}
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                variant="contained"
                size="large"
              >
                Next
              </Button>
            )}
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

export default CreateServer;