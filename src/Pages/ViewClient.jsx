import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Container,
  Paper,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Divider,
  Chip,
  Grid,
  InputAdornment,
  MenuItem,
  useTheme,
  useMediaQuery,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar
} from '@mui/material';
import {
  Person,
  Phone,
  Source,
  CalendarToday,
  Call,
  FollowTheSigns,
  Notes,
  Save,
  ArrowBack,
  History,
  AccessTime,
  Whatshot,
  TrendingUp,
  AcUnit
} from '@mui/icons-material';
import { supabase } from '../supabaseClient';
import React from 'react';

export default function ClientView({ id: propId, isDrawer = false, onClose, onUpdate }) {
  const { id: paramId } = useParams();
  const id = propId || paramId;
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [client, setClient] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newRemark, setNewRemark] = useState('');

  // Status options
  const callStatusOptions = [
    'Not Called', 'Called', 'Busy', 'Switched Off', 'Not Reachable', 'Wrong Number'
  ];

  const followUpStatusOptions = [
    'Pending', 'Followed Up', 'Converted', 'Not Interested'
  ];

  useEffect(() => {
    if (id) fetchClientData();
  }, [id]);

  const fetchClientData = async () => {
    try {
      // Fetch Client
      const { data: clientData, error: clientError } = await supabase
        .from('leads')
        .select('*')
        .eq('id', id)
        .single();

      if (clientError) throw clientError;
      setClient(clientData);

      // Fetch Logs
      await fetchLogs();

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    const { data } = await supabase
      .from('lead_logs')
      .select('*')
      .eq('lead_id', id)
      .order('created_at', { ascending: false });
    if (data) setLogs(data);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setClient(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!client) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      // 1. Update Lead Details
      const updates = {
        call_status: client.call_status,
        follow_up_status: client.follow_up_status,
        next_call_date: client.next_call_date || null,
        // Update the main remark field on the lead only if a new one is typed
        ...(newRemark ? { remark: newRemark } : {})
      };

      const { error: updateError } = await supabase
        .from('leads')
        .update(updates)
        .eq('id', id);

      if (updateError) throw updateError;

      // 2. Log History (if new remark or status update)
      if (newRemark) {
        const { error: logError } = await supabase
          .from('lead_logs')
          .insert([{
            lead_id: id,
            remark: newRemark,
            status: client.call_status
          }]);

        if (logError) throw logError;
        setNewRemark(''); // Clear input
        await fetchLogs(); // Refresh history
      }

      setSuccess('Updated successfully!');
      if (onUpdate) onUpdate(); // Refresh parent list
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getStatusChip = (status) => {
    switch (status) {
      case 'Converted': return <Chip label="Converted" color="success" size="small" />;
      case 'Not Interested': return <Chip label="Not Interested" color="error" size="small" />;
      case 'Followed Up': return <Chip label="Followed Up" color="warning" size="small" />;
      case 'Pending': return <Chip label="Pending" color="info" size="small" />;
      default: return <Chip label={status} size="small" />;
    }
  };

  const getPotentialIcon = (potential) => {
    switch (potential) {
      case 'Hot': return <Whatshot color="error" />;
      case 'Warm': return <TrendingUp color="warning" />;
      case 'Cold': return <AcUnit color="info" />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (!client) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <Alert severity="error">Client not found</Alert>
        <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => navigate(-1)} sx={{ mt: 2 }}>
          Back to list
        </Button>
      </Container>
    );
  }

  // Wrapper for Drawer vs Page
  const Wrapper = isDrawer ? Box : Container;
  const wrapperProps = isDrawer ? { sx: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' } } : { className: 'mt-10', maxWidth: 'lg', sx: { py: isMobile ? 2 : 4 } };

  return (
    <Wrapper {...wrapperProps}>
      {!isDrawer && (
        <Box sx={{ mb: 2 }}>
          <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => navigate(-1)} >
            Back to List
          </Button>
        </Box>
      )}

      {isDrawer && (
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-start', flexShrink: 0, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Button onClick={onClose} startIcon={<ArrowBack />}>Close</Button>
        </Box>
      )}

      <Grid container direction="row" wrap="nowrap" sx={{ flexGrow: 1, overflow: 'hidden', height: '100%', width: '100%' }}>
        {/* Left Column: Client Details & Form */}
        <Grid item xs={12} md={4} sx={{ height: '100%', overflowY: 'auto', p: isDrawer ? 2 : 0 }}>
          <Paper elevation={isDrawer ? 0 : 3} sx={{ borderRadius: isDrawer ? 0 : 3, overflow: 'hidden', p: 2, minHeight: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6" component="h1" fontWeight="bold" color="primary">
                Client Details
              </Typography>
              {client.lead_potential && (
                <Chip
                  icon={getPotentialIcon(client.lead_potential)}
                  label={client.lead_potential}
                  color="primary"
                  variant="outlined"
                  sx={{ fontWeight: 'bold' }}
                />
              )}
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

            <Grid container spacing={2}>
              {/* Row 1: Basic Info */}
              <Grid item xs={6}>
                <TextField
                  fullWidth size="small" label="Name" value={client.name || ''}
                  InputProps={{ readOnly: true, startAdornment: <InputAdornment position="start"><Person fontSize="small" color="action" /></InputAdornment> }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth size="small" label="Mobile" value={client.mobile || ''}
                  InputProps={{ readOnly: true, startAdornment: <InputAdornment position="start"><Phone fontSize="small" style={{ color: 'green' }} /></InputAdornment> }}
                />
              </Grid>

              {/* Row 2: Source & Time */}
              <Grid item xs={6}>
                <TextField
                  fullWidth size="small" label="Source" value={client.lead_source || ''}
                  InputProps={{ readOnly: true, startAdornment: <InputAdornment position="start"><Source fontSize="small" color="action" /></InputAdornment> }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth size="small" label="Pref. Time" value={client.preferred_time || 'Anytime'}
                  InputProps={{ readOnly: true, startAdornment: <InputAdornment position="start"><AccessTime fontSize="small" color="action" /></InputAdornment> }}
                />
              </Grid>

              <Grid item xs={12}>
                <Divider><Typography variant="caption" color="text.secondary">UPDATE STATUS</Typography></Divider>
              </Grid>

              {/* Row 3: Live Status */}
              <Grid item xs={4}>
                <TextField
                  select fullWidth size="small" label="Call Status" name="call_status" value={client.call_status || ''} onChange={handleChange}
                >
                  {callStatusOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={4}>
                <TextField
                  select fullWidth size="small" label="Follow-up" name="follow_up_status" value={client.follow_up_status || ''} onChange={handleChange}
                >
                  {followUpStatusOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={4}>
                <TextField
                  fullWidth size="small" label="Next Call" name="next_call_date" type="date" value={client.next_call_date || ''} onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              {/* Remarks Area */}
              <Grid item xs={12}>

                <TextField
                  fullWidth
                  label="Add New Remark"
                  value={newRemark}
                  onChange={(e) => setNewRemark(e.target.value)}
                  multiline
                  rows={3}
                  placeholder="Type new call notes here..."
                  variant="outlined"
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Notes color="action" /></InputAdornment>,
                    style: { fontSize: '1rem', lineHeight: '1.5', width: '400px' }
                  }}
                  sx={{ bgcolor: 'white' }}
                />
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                  <Button variant="contained" onClick={handleSave} disabled={saving} size="small" startIcon={<Save />}>
                    {saving ? 'Saving...' : 'Save & Log'}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Right Column: History Timeline */}
        <Grid item xs={12} md={8} sx={{ height: '100%', width: '1000px', overflow: 'hidden', p: isDrawer ? 2 : 0, borderLeft: '1px solid #e0e0e0' }}>
          <Paper elevation={3} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 2, overflow: 'hidden', bgcolor: '#fafafa' }}>
            <Box sx={{ p: 1.5, bgcolor: '#fff', borderBottom: 1, borderColor: '#eee' }}>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#444' }}>
                <History fontSize="small" /> Activity History
              </Typography>
            </Box>

            <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 0 }}>
              {logs.length === 0 ? (
                <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 3 }}>
                  No history yet. Be the first to add one!
                </Typography>
              ) : (
                <List dense>
                  {logs.map((log) => (
                    <ListItem key={log.id} alignItems="flex-start" divider sx={{ px: 1 }}>
                      <ListItemText
                        primary={
                          <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <AccessTime fontSize="inherit" color="disabled" sx={{ fontSize: 14 }} />
                              <Typography variant="button" sx={{ fontWeight: 'bold', color: '#1976d2', fontSize: '0.75rem' }}>
                                {log.status.toUpperCase()}
                              </Typography>
                            </Box>
                            <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#333' }}>
                              {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </Typography>
                          </Box>
                        }
                        secondary={
                          <Typography variant="body2" color="text.primary" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                            {log.remark}
                          </Typography>
                        }
                        disableTypography
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Wrapper>
  );
}