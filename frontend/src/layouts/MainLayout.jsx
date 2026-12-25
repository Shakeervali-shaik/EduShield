import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { Container, Row, Col } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';

const MainLayout = () => {
  const { user, logout } = useAuth();

  return (
    <Container fluid className="p-0 vh-100 d-flex flex-column">
      <div className="bg-primary text-white p-3 d-flex justify-content-between align-items-center">
        <h4 className="mb-0">EduShield</h4>
        <div className="d-flex align-items-center">
          <span className="me-3 d-none d-md-inline">Welcome, <strong>{user?.name}</strong> ({user?.role})</span>
          <button className="btn btn-light btn-sm" onClick={logout}>Logout</button>
        </div>
      </div>
      
      <Row className="flex-grow-1 m-0">
        <Col md={2} className="bg-dark text-white p-0">
          <Sidebar role={user?.role} />
        </Col>
        <Col md={10} className="p-4 bg-light overflow-auto">
          <Outlet />
        </Col>
      </Row>
    </Container>
  );
};

export default MainLayout;
