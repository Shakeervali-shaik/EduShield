import React, { useState, useEffect } from 'react';
import { Container, Card, Button, ProgressBar, Spinner, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api from '../services/api';

const ProfileLockWrapper = ({ children }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/student/profile');
        setProfile(res.data);
      } catch (err) {
        setError('Failed to evaluate profile completion status');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">Checking profile credentials...</p>
      </Container>
    );
  }

  const completion = profile?.profile?.profileCompletion || 0;

  if (completion < 90) {
    return (
      <Container className="py-5">
        <Card className="border-0 shadow-lg p-5 rounded-4 text-center max-w-600 mx-auto bg-white">
          <div className="display-1 text-warning mb-4 animate-pulse">🔒</div>
          <h3 className="fw-bold text-dark mb-2">Access Locked</h3>
          <p className="text-secondary mb-4">
            Please complete your profile to access academic resources. Institutional guidelines require students to fill in at least <strong>90%</strong> of their registry details before accessing materials, quizzes, assignments, and results.
          </p>

          <Card className="border border-light-subtle bg-light p-4 rounded-3 mb-4">
            <h6 className="fw-semibold mb-2 text-dark">Current Profile Completion</h6>
            <div className="h3 fw-bold text-primary mb-3">{completion}%</div>
            <ProgressBar 
              now={completion} 
              variant="warning" 
              className="bg-secondary bg-opacity-10"
              style={{ height: '10px', borderRadius: '5px' }}
            />
            <small className="text-muted d-block mt-2">
              Missing fields count: {Math.round((100 - completion) / (100 / 18))} fields left to fill.
            </small>
          </Card>

          <Button 
            as={Link} 
            to="/student/account" 
            variant="primary" 
            className="px-5 py-3 rounded-pill fw-bold shadow"
          >
            ✏️ Complete Profile Now
          </Button>
        </Card>
        <style dangerouslySetInnerHTML={{ __html: `
          .max-w-600 { max-width: 600px; }
          .animate-pulse {
            animation: pulse 2s infinite;
          }
          @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
          }
        `}} />
      </Container>
    );
  }

  // Profile is complete enough, render children normally
  return children;
};

export default ProfileLockWrapper;
