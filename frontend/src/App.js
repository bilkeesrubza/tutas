import React, { useState, useEffect } from 'react';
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
import { FeedbackProvider, useFeedback } from './components/FeedbackProvider';
import api from './api';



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
function AppContent() {
  const { notify } = useFeedback();
  const [scheduledClasses, setScheduledClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('currentUser');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!currentUser && token) {
      api
        .get('accounts/me/')
        .then((res) => {
          const userObj = {
            id: res.data.user_id,
            email: res.data.email,
            role: res.data.role,
            name: res.data.name,
            token,
          };
          localStorage.setItem('currentUser', JSON.stringify(userObj));
          setCurrentUser(userObj);
        })
        .catch(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('currentUser');
        });
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !localStorage.getItem('token')) return;
    let cancelled = false;

    const fetchData = async () => {
      setIsLoadingData(true);
      try {
        const [
          studentsRes,
          teachersRes,
          subjectsRes,
          enrollmentsRes,
          classesRes,
        ] = await Promise.allSettled([
          api.get('students/'),
          api.get('teachers/'),
          api.get('subjects/'),
          api.get('enrollments/'),
          api.get('classes/'),
        ]);

        if (cancelled) return;

        const studentsList =
          studentsRes.status === 'fulfilled' && Array.isArray(studentsRes.value.data)
            ? studentsRes.value.data
            : [];
        const teachersList =
          teachersRes.status === 'fulfilled' && Array.isArray(teachersRes.value.data)
            ? teachersRes.value.data
            : [];
        const subjectsList =
          subjectsRes.status === 'fulfilled' && Array.isArray(subjectsRes.value.data)
            ? subjectsRes.value.data
            : [];
        const enrollmentsList =
          enrollmentsRes.status === 'fulfilled' && Array.isArray(enrollmentsRes.value.data)
            ? enrollmentsRes.value.data
            : [];
        const classesList =
          classesRes.status === 'fulfilled' && Array.isArray(classesRes.value.data)
            ? classesRes.value.data
            : [];

        const updatedStudents = studentsList.map((student) => ({
          ...student,
          enrollments: enrollmentsList
            .filter(
              (enrollment) =>
                String(enrollment.student) === String(student.id)
            )
            .map((enrollment) => ({
              ...enrollment,
              enrollmentId: enrollment.id,
              sessionCount: enrollment.total_sessions,
              attendedSessions: enrollment.completed_sessions_count || 0,
              scheduledClasses: classesList.filter(
                (item) => item.enrollment === enrollment.id
              ),
            })),
        }));

        setStudents(updatedStudents);
        setTeachers(teachersList);
        setSubjects(subjectsList);
        setScheduledClasses(classesList);
      } catch (error) {
        console.log('Error fetching data:', error.response?.data || error);
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
    setStudents([]);
    setTeachers([]);
    setSubjects([]);
    setScheduledClasses([]);
  };
  
  // Function to handle adding a new session (enrollment and scheduled classes)
  const handleAddSession = async (newSession) => {
  try {
    // 1. Create Enrollment
    const enrollmentResponse = await api.post('enrollments/', {
      student: newSession.studentId,
      subject: subjects.find(
        (item) => item.name === newSession.subject
      )?.id,
      teacher: Number(newSession.teacher),
      total_sessions: newSession.sessionCount,
      is_active: true,
    });

    const enrollmentId = enrollmentResponse.data.id;

    // 2. Generate class dates based on selected tuition days
    const selectedDays = newSession.sessions.selectedDays;
    const start = newSession.sessions.startDate.split('-').map(Number);
    const end = newSession.sessions.endDate.split('-').map(Number);

    const currentDate = new Date(start[0], start[1] - 1, start[2]);
    const lastDate = new Date(end[0], end[1] - 1, end[2]);

    const scheduledDates = [];

    while (
      currentDate <= lastDate &&
      scheduledDates.length < newSession.sessionCount
    ) {
      const dayName = currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
      });

      if (selectedDays.includes(dayName)) {
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const day = String(currentDate.getDate()).padStart(2, '0');

        scheduledDates.push(`${year}-${month}-${day}`);
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    if (scheduledDates.length === 0) {
      throw new Error('No matching tuition dates found.');
    }

    // 3. Save scheduled classes in Django
    const classResponses = await Promise.all(
      scheduledDates.map((date) =>
        api.post('classes/', {
          enrollment: enrollmentId,
          scheduled_date: date,
          start_time: newSession.sessions.startTime,
          end_time: newSession.sessions.endTime,
          meet_link: newSession.googleMeetLink,
          status: 'scheduled',
        })
      )
    );

    // 4. Update Enrollment in React
    const savedEnrollment = {
      ...newSession,
      id: enrollmentId,
      enrollmentId,
    };

    setStudents((previousStudents) =>
      previousStudents.map((student) =>
        String(student.id) === String(newSession.studentId)
          ? {
              ...student,
              enrollments: [
                ...(student.enrollments || []),
                savedEnrollment,
              ],
            }
          : student
      )
    );

    // 5. Update Scheduled Classes in React
    const savedClasses = classResponses.map((response) => ({
      ...response.data,
      enrollmentId: enrollmentId,
      studentId: newSession.studentId,
      studentName: newSession.studentName,
      subject: newSession.subject,
      teacher: newSession.teacher,
      googleMeetLink: newSession.googleMeetLink,
      date: response.data.scheduled_date,
      time: response.data.start_time,
      endTime: response.data.end_time,
      sessionCount: newSession.sessionCount,
      sessions: newSession.sessions,
    }));

    setScheduledClasses((previousClasses) => [
      ...previousClasses,
      ...savedClasses,
    ]);

    notify.success('Enrollment and scheduled classes saved successfully!');

  } catch (error) {
    console.log('Scheduling error:', error.response?.data || error);
    notify.error('Unable to save enrollment or scheduled classes.');
  }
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
              setStudents={setStudents}
              teachers={teachers}
              subjects={subjects}
              onAddSession={handleAddSession}
              scheduledClasses={scheduledClasses}
              setScheduledClasses={setScheduledClasses}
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
              subjects={subjects}
              students={students}
              isLoadingData={isLoadingData}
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
              subjects={subjects}
              isLoadingData={isLoadingData}
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <FeedbackProvider>
      <AppContent />
    </FeedbackProvider>
  );
}

export default App;