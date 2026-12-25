import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Form, Button, Card, Container, Alert, Row, Col } from 'react-bootstrap';
import '../styles/global.css';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('mentor');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(`/${user.role}-dashboard`);
    }
  }, [user, navigate]);

  // Demo credentials mapping
  const demoCredentials = {
    mentor: { username: 'mentor1', password: 'password123' },
    faculty: { username: 'faculty1', password: 'password123' },
    student: { username: 'student1', password: 'password123' }
  };

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    // Optional: Auto-fill demo credentials on role change
    setUsername(demoCredentials[selectedRole].username);
    setPassword(demoCredentials[selectedRole].password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const userData = await login(username, password);
      navigate(`/${userData.role}-dashboard`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page d-flex align-items-center min-vh-100 py-5">
      <Container>
        <Row className="justify-content-center">
          <Col md={8} lg={6} xl={5}>
            <Card className="shadow-lg border-0 rounded-4 overflow-hidden login-card">
              <div className="bg-primary p-4 text-center text-white brand-header">
                <h2 className="fw-bold mb-0">EduShield</h2>
                <p className="mb-0 opacity-75">Smart College Management</p>
              </div>
              
              <Card.Body className="p-4 p-md-5">
                {error && <Alert variant="danger" className="rounded-3">{error}</Alert>}
                
                <Form onSubmit={handleSubmit}>
                  <div className="role-selector mb-4">
                    <p className="text-muted text-center mb-2 fw-semibold">Select your role</p>
                    <div className="d-flex justify-content-between gap-2">
                      {['mentor', 'faculty', 'student'].map((r) => (
                        <Button
                          key={r}
                          variant={role === r ? 'primary' : 'outline-secondary'}
                          className="flex-fill text-capitalize rounded-pill fw-semibold"
                          onClick={() => handleRoleChange(r)}
                        >
                          {r}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Username</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="rounded-3 p-2 bg-light border-0"
                    />
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-secondary">Password</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="rounded-3 p-2 bg-light border-0"
                    />
                  </Form.Group>

                  <Button 
                    variant="primary" 
                    type="submit" 
                    className="w-100 rounded-pill py-2 fw-bold text-uppercase shadow-sm login-btn"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing In...' : 'Login'}
                  </Button>
                </Form>

                <div className="mt-4 p-3 bg-light rounded-3 text-center demo-credentials border">
                  <p className="text-muted mb-2 small fw-bold text-uppercase">Demo Credentials</p>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="badge bg-secondary">u: {demoCredentials[role].username}</span>
                    <span className="badge bg-secondary">p: {demoCredentials[role].password}</span>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Login;
