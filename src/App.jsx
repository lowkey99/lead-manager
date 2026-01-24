import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import './App.css';
import Login from './components/Auth/login';
import Navbar from './components/Auth/Nav';
import Dashboard from './Pages/Dashboard';
import AddLeadForm from './Pages/AddLead';
import LeadsList from './Pages/Leadlist';
import ClientView from './Pages/ViewClient'
import ProtectedRoute from './components/Auth/ProtectedRoute';
import { useEffect, useState } from 'react';

function AppContent() {
  const location = useLocation();
  const hideNavbarOn = ['/'];
  const showNavbar = !hideNavbarOn.includes(location.pathname);

  return (
    <>
      {showNavbar && <Navbar />}
      <Routes>
        <Route path='/' element={<Login />} />

        {/* Protected Routes */}
        <Route path='/Dashboard' element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />

        <Route path='/AddLead' element={
          <ProtectedRoute>
            <AddLeadForm />
          </ProtectedRoute>
        } />

        <Route path='/Leads' element={
          <ProtectedRoute>
            <LeadsList />
          </ProtectedRoute>
        } />

        <Route path='/ClientView/:id' element={
          <ProtectedRoute>
            <ClientView />
          </ProtectedRoute>
        } />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
