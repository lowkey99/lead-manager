import { useState } from 'react';
import { supabase } from '../../supabaseClient';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Container,
  Paper,
  TextField,
  Button,
  CircularProgress,
  Alert,
  useTheme,
  useMediaQuery,
  InputAdornment  // Added this import
} from '@mui/material';
import { Email, Lock } from '@mui/icons-material';

export default function Login() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate("/Dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: isMobile ? 4 : 8 }}>
      <Paper elevation={3} sx={{ 
        borderRadius: 3, 
        overflow: 'hidden',
        maxWidth: 500,
        mx: 'auto'
      }}>
        <Box
          sx={{
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            p: isMobile ? 2 : 3,
            background: 'linear-gradient(135deg, #1976d2 0%, #0d47a1 100%)',
            textAlign: 'center'
          }}
        >
          <Typography variant={isMobile ? "h6" : "h5"} component="h1" fontWeight="bold">
            Login
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Enter your credentials to access the dashboard
          </Typography>
        </Box>

        <Box sx={{ p: isMobile ? 3 : 4 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleLogin}
            noValidate
            sx={{ mt: 1 }}
          >
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              margin="normal"
              size={isMobile ? "small" : "medium"}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email fontSize={isMobile ? "small" : "medium"} color="action" />
                  </InputAdornment>
                ),
              }}
              variant="outlined"
            />

            <TextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              margin="normal"
              size={isMobile ? "small" : "medium"}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock fontSize={isMobile ? "small" : "medium"} color="action" />
                  </InputAdornment>
                ),
              }}
              variant="outlined"
              sx={{ mt: 3 }}
            />

            <Box sx={{ mt: 4 }}>
              <Button
                type="submit"
                fullWidth
                variant="contained"
                color="primary"
                size={isMobile ? "medium" : "large"}
                disabled={loading}
                sx={{
                  py: isMobile ? 1 : 1.5,
                  fontSize: isMobile ? '0.875rem' : '1rem',
                  textTransform: 'none',
                  boxShadow: '0 2px 10px rgba(25, 118, 210, 0.3)',
                  '&:hover': {
                    boxShadow: '0 4px 14px rgba(25, 118, 210, 0.4)',
                  },
                }}
              >
                {loading ? (
                  <>
                    <CircularProgress size={24} sx={{ mr: 1, color: 'white' }} />
                    Logging in...
                  </>
                ) : (
                  'Login'
                )}
              </Button>
            </Box>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}