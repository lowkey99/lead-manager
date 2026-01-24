import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  TextField,
  MenuItem,
  InputAdornment,
  IconButton,
  Button,
  useTheme,
  useMediaQuery,
  Drawer,
  Dialog,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  Search,
  Today,
  CheckCircle,
  Cancel,
  AccessTime,
  ArrowForward,
  Add,
  Edit,
  Whatshot,
  TrendingUp,
  AcUnit
} from '@mui/icons-material';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import AddLeadForm from './AddLead';
import ClientView from './ViewClient';

export default function LeadsList() {
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    followUpStatus: 'all',
    todayFollowUp: false
  });

  // Dialog/Drawer States
  const [openForm, setOpenForm] = useState(false);
  const [viewClientOpen, setViewClientOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  // Reliability States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const navigate = useNavigate();

  useEffect(() => {
    fetchLeads();
  }, []);

  useEffect(() => {
    filterLeads();
  }, [leads, filters, searchTerm]);

  const fetchLeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setLeads(data || []);
    } catch (err) {
      console.error('Error fetching leads:', err);
      setError("Failed to load leads. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filterLeads = () => {
    let result = [...leads];

    // Apply search filter
    if (searchTerm) {
      result = result.filter(lead =>
        lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.mobile.includes(searchTerm) ||
        lead.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply follow-up status filter
    if (filters.followUpStatus !== 'all') {
      result = result.filter(lead => lead.follow_up_status === filters.followUpStatus);
    }

    // Apply today's follow-up filter
    if (filters.todayFollowUp) {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of day
      result = result.filter(lead => {
        if (!lead.next_call_date) return false;
        const followUpDate = new Date(lead.next_call_date);
        followUpDate.setHours(0, 0, 0, 0); // Set to start of day for comparison
        return followUpDate.getTime() === today.getTime();
      });
    }

    setFilteredLeads(result);
    setPage(0); // Reset to first page when filters change
  };

  const handleAddLead = () => {
    setSelectedLead(null);
    setOpenForm(true);
  };

  const handleEditLead = (lead) => {
    setSelectedLead(lead);
    setOpenForm(true);
  };

  const handleViewClient = (lead) => {
    setSelectedLead(lead);
    setViewClientOpen(true);
  };

  const handleFormSuccess = () => {
    setOpenForm(false);
    fetchLeads(); // Refresh the leads list
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const getStatusChip = (status) => {
    switch (status) {
      case 'Converted':
        return <Chip icon={<CheckCircle />} label="Converted" color="success" size="small" />;
      case 'Not Interested':
        return <Chip icon={<Cancel />} label="Not Interested" color="error" size="small" />;
      case 'Followed Up':
        return <Chip icon={<AccessTime />} label="Followed Up" color="warning" size="small" />;
      default:
        return <Chip label={status} size="small" />;
    }
  };

  const getPotentialIcon = (potential) => {
    // Return simple icons or text for the list view to save space
    if (potential === 'Hot') return <Whatshot color="error" fontSize="small" />;
    if (potential === 'Warm') return <TrendingUp color="warning" fontSize="small" />;
    if (potential === 'Cold') return <AcUnit color="info" fontSize="small" />;
    return null;
  };

  return (
    <Container className='mt-10' maxWidth="xl" sx={{ py: isMobile ? 2 : 4 }}>
      <Paper elevation={3} sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Box sx={{ p: isMobile ? 2 : 3, bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" component="h1" fontWeight="bold">
              Leads Management
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleAddLead}
              size={isMobile ? "small" : "medium"}
            >
              Add Lead
            </Button>
          </Box>

          {/* Error Message */}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Filter Controls */}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
            <TextField
              select
              label="Follow-up Status"
              value={filters.followUpStatus}
              onChange={(e) => setFilters({ ...filters, followUpStatus: e.target.value })}
              size="small"
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="Pending">Pending</MenuItem>
              <MenuItem value="Followed Up">Followed Up</MenuItem>
              <MenuItem value="Converted">Converted</MenuItem>
              <MenuItem value="Not Interested">Not Interested</MenuItem>
            </TextField>

            <Button
              variant={filters.todayFollowUp ? "contained" : "outlined"}
              startIcon={<Today />}
              onClick={() => setFilters({ ...filters, todayFollowUp: !filters.todayFollowUp })}
              size="small"
              color="primary"
            >
              Today's Follow-ups
            </Button>

            <TextField
              placeholder="Search leads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
              sx={{ ml: 'auto', minWidth: 200 }}
            />
          </Box>

          {/* Leads Table */}
          <TableContainer>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Table size={isMobile ? "small" : "medium"}>
                <TableHead>
                  <TableRow>
                    <TableCell width="50">Pot.</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Contact</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Next Follow-up</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredLeads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        <Typography sx={{ py: 2, color: 'text.secondary' }}>
                          No leads found.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLeads
                      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                      .map((lead) => (
                        <TableRow key={lead.id} hover>
                          <TableCell>
                            {getPotentialIcon(lead.lead_potential)}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 'medium' }}>{lead.name}</TableCell>
                          <TableCell>{lead.mobile}</TableCell>
                          <TableCell>
                            {getStatusChip(lead.follow_up_status)}
                          </TableCell>
                          <TableCell>
                            {lead.next_call_date ? new Date(lead.next_call_date).toLocaleDateString() : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <IconButton size="small" onClick={() => handleEditLead(lead)} title="Quick Edit">
                              <Edit fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={() => handleViewClient(lead)} title="View History">
                              <ArrowForward fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            )}
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredLeads.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Box>
      </Paper>

      {/* View Client Drawer */}
      <Drawer
        anchor="left"
        open={viewClientOpen}
        onClose={() => setViewClientOpen(false)}
      >
        <Box sx={{ width: isMobile ? '100vw' : 900, height: '100%' }}>
          {selectedLead && (
            <ClientView
              id={selectedLead.id}
              isDrawer={true}
              onClose={() => setViewClientOpen(false)}
              onUpdate={fetchLeads}
            />
          )}
        </Box>
      </Drawer>

      {/* Add/Edit Lead Dialog */}
      <Dialog
        open={openForm}
        onClose={() => setOpenForm(false)}
        fullWidth
        maxWidth="md"
      >
        <AddLeadForm
          id={selectedLead?.id || null}
          onSuccess={handleFormSuccess}
          onCancel={() => setOpenForm(false)}
          isModal={true}
        />
      </Dialog>
    </Container>
  );
}