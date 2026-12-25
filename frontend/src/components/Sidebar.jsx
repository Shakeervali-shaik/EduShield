import React, { useState, useEffect } from 'react';
import { Nav, Form } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';
import { 
  FaChartBar, 
  FaSitemap, 
  FaUserGraduate, 
  FaChalkboardTeacher, 
  FaCalendarCheck, 
  FaClock, 
  FaFileAlt, 
  FaUsers, 
  FaRobot, 
  FaCog, 
  FaBookOpen, 
  FaAward, 
  FaFileSignature, 
  FaPoll, 
  FaComments, 
  FaUser,
  FaUserShield,
  FaBullhorn
} from 'react-icons/fa';

const Sidebar = ({ role }) => {
  const [sections, setSections] = useState([]);
  const [activeSectionId, setActiveSectionId] = useState(localStorage.getItem('edushield_active_section') || '');
  
  const location = useLocation();
  const activePath = location.pathname;

  useEffect(() => {
    const fetchSections = async () => {
      try {
        let res;
        if (role === 'mentor') {
          res = await api.get('/mentor/sections');
        } else if (role === 'faculty') {
          res = await api.get('/faculty/sections');
        }
        if (res && res.data) {
          setSections(res.data);
          // Auto-select first section if none is active
          if (!localStorage.getItem('edushield_active_section') && res.data.length > 0) {
            localStorage.setItem('edushield_active_section', res.data[0]._id);
            setActiveSectionId(res.data[0]._id);
          }
        }
      } catch (err) {
        console.error("Failed to load sections in sidebar", err);
      }
    };

    if (role === 'mentor' || role === 'faculty') {
      fetchSections();
    }
  }, [role]);

  const handleSectionSelect = (e) => {
    const val = e.target.value;
    localStorage.setItem('edushield_active_section', val);
    setActiveSectionId(val);
    window.location.reload(); // Reload to refresh active views
  };

  // 1. Mentor Portal Menu List
  const mentorLinks = [
    { name: 'Dashboard', path: '/mentor-dashboard', icon: <FaChartBar /> },
    { name: 'Sections', path: '/mentor/sections', icon: <FaSitemap /> },
    { name: 'Faculty', path: '/mentor/faculty', icon: <FaChalkboardTeacher /> },
    { name: 'Student Management', path: '/mentor/student-management', icon: <FaUserGraduate /> },
    { name: 'Student Progress', path: '/mentor/student-progress', icon: <FaAward /> },
    { name: 'Support Board', path: '/mentor/learning-support-admin', icon: <FaBookOpen /> },
    { name: 'Leave Requests', path: '/mentor/leaves', icon: <FaFileSignature /> },
    { name: 'Messages', path: '/mentor/messages', icon: <FaComments /> },
    { name: 'Announcements', path: '/mentor/announcements', icon: <FaBullhorn /> },
    { name: 'Attendance', path: '/mentor/attendance-reports', icon: <FaCalendarCheck /> },
    { name: 'Timetable', path: '/mentor/timetable', icon: <FaClock /> },
    { name: 'Parent Details', path: '/mentor/parent-details', icon: <FaUsers /> },
    { name: 'AI Buddy', path: '/mentor/ai-buddy', icon: <FaRobot /> },
    { name: 'Settings', path: '/mentor/settings', icon: <FaCog /> }
  ];

  // 2. Faculty Portal Menu List
  const facultyLinks = [
    { name: 'Dashboard', path: '/faculty-dashboard', icon: <FaChartBar /> },
    { name: 'Sections', path: '/faculty/sections', icon: <FaSitemap /> },
    { name: 'Attendance', path: '/faculty/attendance', icon: <FaCalendarCheck /> },
    { name: 'Marks Entry', path: '/faculty/marks-entry', icon: <FaAward /> },
    { name: 'Support Board', path: '/faculty/learning-support-admin', icon: <FaBookOpen /> },
    { name: 'Materials', path: '/faculty/materials', icon: <FaBookOpen /> },
    { name: 'Quizzes', path: '/faculty/quizzes', icon: <FaAward /> },
    { name: 'Assignments', path: '/faculty/assignments', icon: <FaFileSignature /> },
    { name: 'Practical Work', path: '/faculty/practical-work', icon: <FaFileSignature /> },
    { name: 'Results', path: '/faculty/results', icon: <FaPoll /> },
    { name: 'Announcements', path: '/faculty/announcements', icon: <FaBullhorn /> },
    { name: 'Messages', path: '/faculty/messages', icon: <FaComments /> },
    { name: 'AI Buddy', path: '/faculty/ai-assistant', icon: <FaRobot /> },
    { name: 'Settings', path: '/faculty/account', icon: <FaCog /> }
  ];

  // 3. Student Portal Menu List
  const studentLinks = [
    { name: 'Dashboard', path: '/student-dashboard', icon: <FaChartBar /> },
    { name: 'Success Hub', path: '/student/success-hub', icon: <FaAward /> },
    { name: 'Career Guidance', path: '/student/career-guidance', icon: <FaUserGraduate /> },
    { name: 'Personalized Tutoring', path: '/student/tutoring', icon: <FaChalkboardTeacher /> },
    { name: 'Learning Support', path: '/student/learning-support', icon: <FaBookOpen /> },
    { name: 'Practical Learning', path: '/student/practical-learning', icon: <FaFileSignature /> },
    { name: 'Leave Apply', path: '/student/leaves', icon: <FaFileSignature /> },
    { name: 'Subjects', path: '/student/subjects', icon: <FaBookOpen /> },
    { name: 'Attendance', path: '/student/analytics', icon: <FaCalendarCheck /> },
    { name: 'Materials', path: '/student/materials', icon: <FaFileAlt /> },
    { name: 'Quizzes', path: '/student/quizzes', icon: <FaAward /> },
    { name: 'Assignments', path: '/student/assignments', icon: <FaFileSignature /> },
    { name: 'Results', path: '/student/results', icon: <FaPoll /> },
    { name: 'Announcements', path: '/student/announcements', icon: <FaBullhorn /> },
    { name: 'Messages', path: '/student/messages', icon: <FaComments /> },
    { name: 'AI Buddy', path: '/student/ai-buddy', icon: <FaRobot /> },
    { name: 'Profile', path: '/student/account', icon: <FaUser /> },
    { name: 'Settings', path: '/student/account', icon: <FaCog /> }
  ];

  let currentLinks = [];
  let showSelector = false;

  if (role === 'mentor') {
    currentLinks = mentorLinks;
    showSelector = true;
  } else if (role === 'faculty') {
    currentLinks = facultyLinks;
    showSelector = true;
  } else if (role === 'student') {
    currentLinks = studentLinks;
    showSelector = false;
  }

  const activeSectionObj = sections.find(s => s._id === activeSectionId);

  return (
    <div className="d-flex flex-column h-100 bg-dark text-white border-end border-secondary">
      {/* Global Section Selector */}
      {showSelector && (
        <div className="p-3 border-bottom border-secondary bg-dark-subtle">
          <Form.Group className="mb-0">
            <Form.Label className="small text-muted fw-bold text-uppercase d-flex align-items-center gap-2 mb-2">
              <FaSitemap className="text-primary" /> Active Section
            </Form.Label>
            <Form.Select 
              size="sm" 
              value={activeSectionId} 
              onChange={handleSectionSelect}
              className="bg-dark text-white border-secondary rounded-3"
              style={{ fontSize: '12px' }}
            >
              <option value="">-- Choose Section --</option>
              {sections.map(s => (
                <option key={s._id} value={s._id}>
                  {s.className || s.name} - {s.sectionName || s.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          {activeSectionObj && (
            <div className="text-success small fw-semibold mt-2 text-center" style={{ fontSize: '11px' }}>
              ✓ Locked Section {activeSectionObj.sectionName || activeSectionObj.name}
            </div>
          )}
        </div>
      )}

      {/* Renders Menu Items */}
      <Nav className="flex-column p-3 flex-grow-1 overflow-auto">
        <div className="text-uppercase small text-muted fw-bold mb-3 ps-2" style={{ fontSize: '10px', letterSpacing: '1px' }}>
          Portal Navigator
        </div>
        {currentLinks.map((link, idx) => {
          const isActive = activePath === link.path;
          return (
            <Nav.Link
              as={Link}
              to={link.path}
              key={idx}
              className={`text-white mb-2 p-2 rounded transition-all d-flex align-items-center gap-3 ${
                isActive 
                  ? 'bg-primary border-start border-4 border-light fw-bold shadow-sm' 
                  : 'hover-bg opacity-75'
              }`}
              style={{ fontSize: '13px' }}
            >
              <span className="fs-6 d-flex align-items-center">{link.icon}</span>
              <span>{link.name}</span>
            </Nav.Link>
          );
        })}
      </Nav>

      <style dangerouslySetInnerHTML={{ __html: `
        .hover-bg:hover {
          background-color: rgba(255, 255, 255, 0.1);
          opacity: 1;
        }
        .transition-all {
          transition: all 0.2s ease-in-out;
        }
      `}} />
    </div>
  );
};

export default Sidebar;