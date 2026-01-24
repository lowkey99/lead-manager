import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { useSession } from "@supabase/auth-helpers-react";
import {
  Box,
  Typography,
  Container,
  Paper,
  Grid,
  TextField,
  MenuItem,
  InputAdornment,
  Button,
  CircularProgress,
  Alert,
  Snackbar,
  useTheme,
  useMediaQuery,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Stack,
  Divider
} from '@mui/material';
import {
  Phone,
  Person,
  Source,
  Call,
  FollowTheSigns,
  CalendarToday,
  Notes,
  Edit,
  Delete,
  Close,
  AccessTime,
  Whatshot,
  TrendingUp,
  AcUnit
} from '@mui/icons-material';

// Constants
const LEAD_SOURCES = [
  { value: 'Facebook', label: 'Facebook' },
  { value: 'Referral', label: 'Referral' },
  { value: 'Website', label: 'Website' },
  { value: 'Walk-in', label: 'Walk-in' },
  { value: 'Other', label: 'Other' },
];

const CALL_STATUSES = [
  { value: 'Not Called', label: 'Not Called' },
  { value: 'Called', label: 'Called' },
  { value: 'Busy', label: 'Busy' },
  { value: 'Switched Off', label: 'Switched Off' },
  { value: 'Not Reachable', label: 'Not Reachable' },
  { value: 'Wrong Number', label: 'Wrong Number' },
];

const FOLLOW_UP_STATUSES = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Followed Up', label: 'Followed Up' },
  { value: 'Converted', label: 'Converted' },
  { value: 'Not Interested', label: 'Not Interested' },
];

const INITIAL_FORM_STATE = {
  name: "",
  mobile: "",
  lead_source: "Facebook",
  call_status: "Not Called",
  follow_up_status: "Pending",
  next_call_date: "",
  remark: "",
  lead_potential: "Warm",
  preferred_time: ""
};

const AddLeadForm = ({ id = null, onSuccess = () => { }, onCancel = () => { }, isModal = false }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const session = useSession();
  const [form, setForm] = useState(INITIAL_FORM_STATE);
  const [loading, setLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info"
  });
  const isEditMode = id !== null;

  const showSnackbar = (message, severity) => {
    setSnackbar({ open: true, message, severity });
  };

  const handleSnackbarClose = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  useEffect(() => {
    if (isEditMode) {
      fetchLead();
    }
  }, [id]);

  const fetchLead = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      if (data) {
        setForm({
          name: data.name || "",
          mobile: data.mobile || "",
          lead_source: data.lead_source || "Facebook",
          call_status: data.call_status || "Not Called",
          follow_up_status: data.follow_up_status || "Pending",
          next_call_date: data.next_call_date || "",
          remark: "", // Reset remark for new entry log
          lead_potential: data.lead_potential || "Warm",
          preferred_time: data.preferred_time || ""
        });
      }
    } catch (error) {
      console.error("Error fetching lead:", error.message);
      showSnackbar("Error fetching lead: " + error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleChipSelect = (name, value) => {
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const setRelativeDate = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    setForm(prev => ({ ...prev, next_call_date: date.toISOString().split('T')[0] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!session) {
      showSnackbar("User not logged in", "error");
      return;
    }

    setLoading(true);

    const safeSave = async (payload, isRetry = false) => {
      try {
        if (isEditMode) {
          const { error } = await supabase
            .from("leads")
            .update(payload)
            .eq("id", id);
          if (error) throw error;
          showSnackbar("Lead updated successfully!", "success");
          return id; // Return existing ID
        } else {
          const { data, error } = await supabase.from("leads").insert([{
            ...payload,
            user_id: session.user.id
          }]).select();

          if (error) throw error;
          if (!data || !data[0]) throw new Error("No data returned");
          showSnackbar("Lead added successfully!", "success");
          return data[0].id; // Return new ID
        }
      } catch (originalError) {
        // Check for missing column error (Postgres error 42703 or specific message)
        if (!isRetry && originalError.message && (
          originalError.message.includes("Could not find the") ||
          originalError.message.includes("column")
        )) {
          console.warn("Database missing columns, attempting fallback...");

          // Fallback: Remove new fields and append to remark
          const { lead_potential, preferred_time, remark, ...safePayload } = payload;
          const newRemark = `${remark || ''}\n\n[System Note: DB missing columns]\nPotential: ${lead_potential}\nPreferred Time: ${preferred_time}`;

          return await safeSave({ ...safePayload, remark: newRemark }, true);
        }
        throw originalError;
      }
    };

    try {
      // 1. Prepare Data
      const leadData = {
        name: form.name,
        mobile: form.mobile,
        lead_source: form.lead_source,
        call_status: form.call_status,
        follow_up_status: form.follow_up_status,
        next_call_date: form.next_call_date || null,
        lead_potential: form.lead_potential,
        preferred_time: form.preferred_time,
        remark: form.remark ? form.remark : undefined
      };

      // 2. Attempt Save (with auto-fallback)
      const currentLeadId = await safeSave(leadData);

      // 3. Log History (If remark is present or status changed)
      // We assume 'lead_logs' table exists. If it fails, we catch it but don't stop the flow.
      if (currentLeadId && form.remark) {
        try {
          await supabase.from("lead_logs").insert([{
            lead_id: currentLeadId,
            remark: form.remark,
            status: form.call_status
          }]);
        } catch (logError) {
          console.warn("History log failed (likely table missing)", logError);
        }
      }

      onSuccess();
    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'adding'} lead:`, error.message);
      showSnackbar(`Error: ${error.message}. Please check DB schema.`, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("leads")
        .delete()
        .eq("id", id);

      if (error) throw error;
      showSnackbar("Lead deleted successfully!", "success");
      onSuccess();
    } catch (error) {
      console.error("Error deleting lead:", error.message);
      showSnackbar("Error deleting lead: " + error.message, "error");
    } finally {
      setLoading(false);
      setDeleteConfirmOpen(false);
    }
  };

  // Wrapper Logic
  const OuterContainer = isModal ? Box : Container;
  const InnerPaper = isModal ? Box : Paper;

  const containerProps = isModal ? { sx: { p: 0 } } : { className: "mt-10", maxWidth: "md", sx: { py: isMobile ? 2 : 4 } };
  const paperProps = isModal ? { sx: { borderRadius: 0 } } : { elevation: 3, sx: { borderRadius: 3, overflow: 'hidden' } };

  return (
    <OuterContainer {...containerProps}>
      <InnerPaper {...paperProps}>
        <Box
          sx={{
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            p: isMobile ? 2 : 3,
            background: 'linear-gradient(135deg, #1976d2 0%, #0d47a1 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <Box>
            <Typography variant={isMobile ? "h6" : "h5"} component="h1" fontWeight="bold">
              {isEditMode ? 'Call Console' : 'New Lead Entry'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>
              {isEditMode ? 'Log call details and status' : 'Quickly add a new lead'}
            </Typography>
          </Box>

          {isEditMode && (
            <IconButton
              onClick={onCancel}
              sx={{ color: 'white' }}
            >
              <Close />
            </IconButton>
          )}
        </Box>

        <Box sx={{ p: isModal ? 2 : (isMobile ? 2 : 4) }}>
          <Box component="form" onSubmit={handleSubmit} noValidate>

            {/* Section 1: Lead Info */}
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: isModal ? 1 : 2, textTransform: 'uppercase', letterSpacing: 1 }}>
              Client Information
            </Typography>

            <Grid container spacing={2} sx={{ mb: 4 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Client Name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Person color="action" /></InputAdornment>,
                  }}
                  variant="outlined"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Mobile Number"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  required
                  inputProps={{ pattern: "[0-9]{10}", maxLength: 10 }}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Phone color="action" /></InputAdornment>,
                  }}
                  variant="outlined"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  label="Lead Source"
                  name="lead_source"
                  value={form.lead_source}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Source color="action" /></InputAdornment>,
                  }}
                >
                  {LEAD_SOURCES.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mr: 2 }}>Potential:</Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip
                      icon={<Whatshot />}
                      label="Hot"
                      color={form.lead_potential === 'Hot' ? 'error' : 'default'}
                      variant={form.lead_potential === 'Hot' ? 'filled' : 'outlined'}
                      onClick={() => handleChipSelect('lead_potential', 'Hot')}
                    />
                    <Chip
                      icon={<TrendingUp />}
                      label="Warm"
                      color={form.lead_potential === 'Warm' ? 'warning' : 'default'}
                      variant={form.lead_potential === 'Warm' ? 'filled' : 'outlined'}
                      onClick={() => handleChipSelect('lead_potential', 'Warm')}
                    />
                    <Chip
                      icon={<AcUnit />}
                      label="Cold"
                      color={form.lead_potential === 'Cold' ? 'info' : 'default'}
                      variant={form.lead_potential === 'Cold' ? 'filled' : 'outlined'}
                      onClick={() => handleChipSelect('lead_potential', 'Cold')}
                    />
                  </Stack>
                </Box>
              </Grid>
            </Grid>

            <Divider sx={{ mb: isModal ? 2 : 4 }} />

            {/* Section 2: Call Result */}
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: isModal ? 1 : 2, textTransform: 'uppercase', letterSpacing: 1 }}>
              Call Result & Follow-up
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  label="Call Outcome"
                  name="call_status"
                  value={form.call_status}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Call color="action" /></InputAdornment>,
                  }}
                >
                  {CALL_STATUSES.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  label="Overall Status"
                  name="follow_up_status"
                  value={form.follow_up_status}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><FollowTheSigns color="action" /></InputAdornment>,
                  }}
                >
                  {FOLLOW_UP_STATUSES.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box>
                  <TextField
                    fullWidth
                    label="Next Call Date"
                    name="next_call_date"
                    type="date"
                    value={form.next_call_date}
                    onChange={handleChange}
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><CalendarToday color="action" /></InputAdornment>,
                    }}
                    InputLabelProps={{ shrink: true }}
                    variant="outlined"
                  />
                  {/* Quick Date Buttons */}
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    <Chip size="small" label="+1 Day" onClick={() => setRelativeDate(1)} />
                    <Chip size="small" label="+2 Days" onClick={() => setRelativeDate(2)} />
                    <Chip size="small" label="+1 Week" onClick={() => setRelativeDate(7)} />
                  </Stack>
                </Box>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                    Preferred Time
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" rowGap={1}>
                    {['Morning', 'Afternoon', 'Evening', 'Weekend'].map((time) => (
                      <Chip
                        key={time}
                        label={time}
                        size="small"
                        color={form.preferred_time === time ? 'primary' : 'default'}
                        variant={form.preferred_time === time ? 'filled' : 'outlined'}
                        onClick={() => handleChipSelect('preferred_time', time)}
                        icon={<AccessTime />}
                      />
                    ))}
                  </Stack>
                </Box>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label={isEditMode ? "New Remark (This Call)" : "Initial Remark"}
                  name="remark"
                  value={form.remark}
                  onChange={handleChange}
                  multiline
                  rows={3}
                  placeholder="What did the client say?"
                  InputProps={{
                    style: { fontSize: '1rem', lineHeight: '1.5', width: '400px' },
                    startAdornment: <InputAdornment position="start"><Notes color="action" /></InputAdornment>,
                  }}
                  variant="outlined"
                />
              </Grid>
            </Grid>

            <Box sx={{ mt: 4, display: 'flex', justifyContent: isEditMode ? 'space-between' : 'flex-end' }}>
              {isEditMode && (
                <Button variant="contained" color="error" startIcon={<Delete />} onClick={() => setDeleteConfirmOpen(true)}>
                  Delete
                </Button>
              )}

              <Box sx={{ display: 'flex', gap: 2 }}>
                {isEditMode && (
                  <Button variant="outlined" onClick={onCancel}>
                    Cancel
                  </Button>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                  size="large"
                  startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Edit />}
                >
                  {loading ? 'Saving...' : 'Save Details'}
                </Button>
              </Box>
            </Box>
          </Box>
        </Box>
      </InnerPaper>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this lead?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </OuterContainer>
  );
};

export default AddLeadForm;