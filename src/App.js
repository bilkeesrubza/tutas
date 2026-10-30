import React, { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './App.css';
import Navbar from './components/public/Navbar';
import Hero from './components/public/Hero';
import CourseSection from './components/public/CourseSection';
import About from './components/public/About';
import Tutors from './components/public/Tutors';
import Contact from './components/public/Contact';
import Footer from './components/public/Footer';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import StudentProfile from './pages/StudentProfile';
function Home() {
  return (
    <div className="home-page">
      <Navbar />
      <Hero />
      <CourseSection />
      <About />
      <Tutors />
      <Contact />
      <Footer />
    </div>
  );
}
function App() {
  const [scheduledClasses, setScheduledClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const handleLogout = () => {
    setCurrentUser(null);
  };
  const handleAddSession = (newSession) => {
    setStudents((previousStudents) =>
      previousStudents.map((student) =>
        String(student.id) === String(newSession.studentId)
          ? {
              ...student,
              enrollments: [
                ...(student.enrollments || []),
                newSession,
              ],
            }
          : student
      )
    );
    setScheduledClasses((previousClasses) => [
      ...previousClasses,
      newSession
    ]);
  };
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/tutors"
          element={<><Navbar /><Tutors /></>}
        />
        <Route
          path="/about"
          element={<><Navbar /><About /></>}
        />
        <Route
          path="/contact"
          element={<><Navbar /><Contact /></>}
        />
        <Route
          path="/login"
          element={
            <Login
              students={students}
              teachers={teachers}
              setCurrentUser={setCurrentUser}
            />
          }
        />
        <Route
          path="/admin-dashboard"
          element={
            <AdminDashboard
              scheduledClasses={scheduledClasses}
              setScheduledClasses={setScheduledClasses}
              teachers={teachers}
              setTeachers={setTeachers}
              students={students}
              setStudents={setStudents}
              subjects={subjects}
              setSubjects={setSubjects}
              currentUser={currentUser}
              handleLogout={handleLogout}
            />
          }
        />
        <Route
          path="/student-profile/:studentId"
          element={
            <StudentProfile
              students={students}
              teachers={teachers}
              subjects={subjects}
              onAddSession={handleAddSession}
            />
          }
        />
        <Route
          path="/teacher-dashboard"
          element={
            <TeacherDashboard
              scheduledClasses={scheduledClasses}
              setScheduledClasses={setScheduledClasses}
              teachers={teachers}
              currentUser={currentUser}
              handleLogout={handleLogout}
            />
          }
        />
        <Route
          path="/student-dashboard"
          element={
            <StudentDashboard
              students={students}
              scheduledClasses={scheduledClasses}
              teachers={teachers}
              currentUser={currentUser}
              handleLogout={handleLogout}
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
export default App;