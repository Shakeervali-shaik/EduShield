import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';

import MentorDashboard from './pages/mentor/MentorDashboard';
import ManageSections from './pages/mentor/ManageSections';
import MentorMessages from './pages/mentor/MentorMessages';
import LeaveRequests from './pages/mentor/LeaveRequests';
import MentorAnnouncements from './pages/mentor/MentorAnnouncements';
import TimetableManager from './pages/mentor/TimetableManager';
import AttendanceReports from './pages/mentor/AttendanceReports';
import ResultsOverview from './pages/mentor/ResultsOverview';
import MentorFacultyMessages from './pages/mentor/MentorFacultyMessages';
import MentorAIDashboard from './pages/mentor/MentorAIDashboard';
import MentorCommunication from './pages/mentor/MentorCommunication';
import MentorAIBuddy from './pages/mentor/MentorAIBuddy';

import FacultyDashboard from './pages/faculty/FacultyDashboard';
import FacultySections from './pages/faculty/FacultySections';
import FacultyTimetable from './pages/faculty/FacultyTimetable';
import AttendanceEntry from './pages/faculty/AttendanceEntry';
import FacultyMaterials from './pages/faculty/FacultyMaterials';
import FacultyQuizzes from './pages/faculty/FacultyQuizzes';
import FacultyAssignments from './pages/faculty/FacultyAssignments';
import FacultyAnnouncements from './pages/faculty/FacultyAnnouncements';
import FacultyAIAssistant from './pages/faculty/FacultyAIAssistant';
import FacultyMessages from './pages/faculty/FacultyMessages';
import FacultyAccount from './pages/faculty/FacultyAccount';
import FacultyResults from './pages/faculty/FacultyResults';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentMessages from './pages/student/StudentMessages';
import StudentMaterials from './pages/student/StudentMaterials';
import StudentQuizzes from './pages/student/StudentQuizzes';
import StudentAssignments from './pages/student/StudentAssignments';
import LeaveApply from './pages/student/LeaveApply';
import StudentAnnouncements from './pages/student/StudentAnnouncements';
import StudentAIBuddy from './pages/student/StudentAIBuddy';
import StudentAccount from './pages/student/StudentAccount';
import StudentResults from './pages/student/StudentResults';
import StudentSubjects from './pages/student/StudentSubjects';

import StudentSuccessHub from './pages/student/StudentSuccessHub';
import CareerGuidance from './pages/student/CareerGuidance';
import PersonalizedTutoring from './pages/student/PersonalizedTutoring';
import LearningSupport from './pages/student/LearningSupport';
import PracticalLearning from './pages/student/PracticalLearning';
import FacultyPracticalWork from './pages/faculty/FacultyPracticalWork';
import MarksEntry from './pages/faculty/MarksEntry';
import StudentProgress from './pages/mentor/StudentProgress';
import LearningSupportAdmin from './pages/faculty/LearningSupportAdmin';

import JoinSection from './pages/JoinSection';
import AIInsights from './pages/student/AIInsights';
import StudentRecommendations from './pages/student/StudentRecommendations';
import MentorAnalytics from './pages/mentor/MentorAnalytics';
import FacultyAnalytics from './pages/faculty/FacultyAnalytics';
import StudentAnalytics from './pages/student/StudentAnalytics';
import MentorAttendanceOverride from './pages/mentor/MentorAttendanceOverride';
import MentorAccountManagement from './pages/mentor/MentorAccountManagement';
import MentorAuditLogs from './pages/mentor/MentorAuditLogs';
import MentorAssignmentReports from './pages/mentor/MentorAssignmentReports';
import AcademicCalendar from './pages/AcademicCalendar';
import FacultyPage from './pages/mentor/FacultyPage';
import ParentDetailsPage from './pages/mentor/ParentDetailsPage';
import MentorSettings from './pages/mentor/MentorSettings';
import ProfileLockWrapper from './components/ProfileLockWrapper';
import StudentManagement from './pages/mentor/StudentManagement';
import ParentCommunication from './pages/mentor/ParentCommunication';

function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={user && user.role ? <Navigate to={`/${user.role}-dashboard`} /> : <Login />}
        />

        <Route
          path="/join-section/:inviteCode"
          element={<JoinSection />}
        />

        <Route element={<MainLayout />}>
          {/* Common Routes */}
          <Route
            path="/academic-calendar"
            element={user ? <AcademicCalendar /> : <Navigate to="/" />}
          />

          {/* Mentor Routes */}
          <Route
            path="/mentor-dashboard"
            element={user && user.role === 'mentor' ? <MentorDashboard /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/sections"
            element={user && user.role === 'mentor' ? <ManageSections /> : <Navigate to="/" />}
          />

          <Route
            path="/mentor/student-management"
            element={user && user.role === 'mentor' ? <StudentManagement /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/faculty"
            element={user && user.role === 'mentor' ? <FacultyPage /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/messages"
            element={user && user.role === 'mentor' ? <MentorMessages /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/parent-communication"
            element={user && user.role === 'mentor' ? <ParentCommunication /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/parent-details"
            element={user && user.role === 'mentor' ? <ParentDetailsPage /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/timetable"
            element={user && user.role === 'mentor' ? <TimetableManager /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/attendance-reports"
            element={user && user.role === 'mentor' ? <AttendanceReports /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/results"
            element={user && user.role === 'mentor' ? <ResultsOverview /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/communication"
            element={user && user.role === 'mentor' ? <MentorCommunication /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/ai-buddy"
            element={user && user.role === 'mentor' ? <MentorAIBuddy /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/leaves"
            element={user && user.role === 'mentor' ? <LeaveRequests /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/announcements"
            element={user && user.role === 'mentor' ? <MentorAnnouncements /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/attendance-override"
            element={user && user.role === 'mentor' ? <MentorAttendanceOverride /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/accounts"
            element={user && user.role === 'mentor' ? <MentorAccountManagement /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/student-progress"
            element={user && user.role === 'mentor' ? <StudentProgress /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/learning-support-admin"
            element={user && user.role === 'mentor' ? <LearningSupportAdmin role="mentor" /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/settings"
            element={user && user.role === 'mentor' ? <MentorSettings /> : <Navigate to="/" />}
          />
          <Route
            path="/mentor/audit-logs"
            element={user && user.role === 'mentor' ? <MentorAuditLogs /> : <Navigate to="/" />}
          />

          {/* Faculty Routes */}
          <Route
            path="/faculty-dashboard"
            element={user && user.role === 'faculty' ? <FacultyDashboard /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/sections"
            element={user && user.role === 'faculty' ? <FacultySections /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/timetable"
            element={user && user.role === 'faculty' ? <FacultyTimetable /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/attendance"
            element={user && user.role === 'faculty' ? <AttendanceEntry /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/messages"
            element={user && user.role === 'faculty' ? <FacultyMessages /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/materials"
            element={user && user.role === 'faculty' ? <FacultyMaterials /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/quizzes"
            element={user && user.role === 'faculty' ? <FacultyQuizzes /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/results"
            element={user && user.role === 'faculty' ? <FacultyResults /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/assignments"
            element={user && user.role === 'faculty' ? <FacultyAssignments /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/announcements"
            element={user && user.role === 'faculty' ? <FacultyAnnouncements /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/ai-assistant"
            element={user && user.role === 'faculty' ? <FacultyAIAssistant /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/account"
            element={user && user.role === 'faculty' ? <FacultyAccount /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/analytics"
            element={user && user.role === 'faculty' ? <FacultyAnalytics /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/practical-work"
            element={user && user.role === 'faculty' ? <FacultyPracticalWork /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/marks-entry"
            element={user && user.role === 'faculty' ? <MarksEntry /> : <Navigate to="/" />}
          />
          <Route
            path="/faculty/learning-support-admin"
            element={user && user.role === 'faculty' ? <LearningSupportAdmin role="faculty" /> : <Navigate to="/" />}
          />

          <Route
            path="/student-dashboard"
            element={user && user.role === 'student' ? <StudentDashboard /> : <Navigate to="/" />}
          />
          <Route
            path="/student/success-hub"
            element={user && user.role === 'student' ? <StudentSuccessHub /> : <Navigate to="/" />}
          />
          <Route
            path="/student/career-guidance"
            element={user && user.role === 'student' ? <CareerGuidance /> : <Navigate to="/" />}
          />
          <Route
            path="/student/tutoring"
            element={user && user.role === 'student' ? <PersonalizedTutoring /> : <Navigate to="/" />}
          />
          <Route
            path="/student/learning-support"
            element={user && user.role === 'student' ? <LearningSupport /> : <Navigate to="/" />}
          />
          <Route
            path="/student/practical-learning"
            element={user && user.role === 'student' ? <PracticalLearning /> : <Navigate to="/" />}
          />
          <Route
            path="/student/subjects"
            element={user && user.role === 'student' ? <ProfileLockWrapper><StudentSubjects /></ProfileLockWrapper> : <Navigate to="/" />}
          />
          <Route
            path="/student/messages"
            element={user && user.role === 'student' ? <StudentMessages /> : <Navigate to="/" />}
          />
          <Route
            path="/student/materials"
            element={user && user.role === 'student' ? <ProfileLockWrapper><StudentMaterials /></ProfileLockWrapper> : <Navigate to="/" />}
          />
          <Route
            path="/student/quizzes"
            element={user && user.role === 'student' ? <ProfileLockWrapper><StudentQuizzes /></ProfileLockWrapper> : <Navigate to="/" />}
          />
          <Route
            path="/student/results"
            element={user && user.role === 'student' ? <ProfileLockWrapper><StudentResults /></ProfileLockWrapper> : <Navigate to="/" />}
          />
          <Route
            path="/student/assignments"
            element={user && user.role === 'student' ? <ProfileLockWrapper><StudentAssignments /></ProfileLockWrapper> : <Navigate to="/" />}
          />
          <Route
            path="/student/leaves"
            element={user && user.role === 'student' ? <LeaveApply /> : <Navigate to="/" />}
          />
          <Route
            path="/student/announcements"
            element={user && user.role === 'student' ? <StudentAnnouncements /> : <Navigate to="/" />}
          />
          <Route
            path="/student/ai-buddy"
            element={user && user.role === 'student' ? <ProfileLockWrapper><StudentAIBuddy /></ProfileLockWrapper> : <Navigate to="/" />}
          />
          <Route
            path="/student/account"
            element={user && user.role === 'student' ? <StudentAccount /> : <Navigate to="/" />}
          />
          <Route
            path="/student/ai-insights"
            element={user && user.role === 'student' ? <AIInsights /> : <Navigate to="/" />}
          />
          <Route
            path="/student/recommendations"
            element={user && user.role === 'student' ? <StudentRecommendations /> : <Navigate to="/" />}
          />
          <Route
            path="/student/analytics"
            element={user && user.role === 'student' ? <StudentAnalytics /> : <Navigate to="/" />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;