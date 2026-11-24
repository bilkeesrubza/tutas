import React, { useState ,useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import './TeacherDashboard.css';
import api from '../api'; // Import the api module

function TeacherDashboard({
  scheduledClasses = [],
  setScheduledClasses,
  teachers = [],
  subjects = [],
  students = [],
  currentUser,
  handleLogout
}) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [attendanceRecords, setAttendanceRecords] = useState([]); // State to hold attendance data
  const [selectedSubject, setSelectedSubject] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
  const fetchClasses = async () => {
  try {
    const response = await api.get('classes/');
    setScheduledClasses(response.data);

    const attendanceResponse = await api.get('attendance/');
    setAttendanceRecords(attendanceResponse.data);

  } catch (error) {
    console.log('Error fetching teacher data:', error.response?.data);
  }
};

  fetchClasses();
}, [setScheduledClasses]);

  // Find the logged-in teacher, rather than always using teachers[0]
  const teacher = teachers.find(
  (item) => item.email === currentUser?.email
) || {};
  

  const teacherName = teacher.name || 'Teacher';
  const teacherEmail = teacher.email || 'No email available';
  const teacherSubjects = Array.isArray(teacher.subjects)
    ? teacher.subjects
    : [];
  console.log(students.map(student => student.enrollments));
  // Filter classes belonging to this teacher
  const myClasses = scheduledClasses;

// Function to get the enrollment object for a given class item
const getEnrollment = (item) => {
  const enrollmentId =
    typeof item.enrollment === 'object'
      ? item.enrollment.id
      : item.enrollment;

  for (const student of students) {
    const enrollment = student.enrollments?.find(
      (enrollmentItem) =>
        String(enrollmentItem.id) === String(enrollmentId)
    );

    if (enrollment) {
      return enrollment;
    }
  }

  return null;
};
const getStudentForClass = (item) => {
  const enrollmentId =
    typeof item.enrollment === 'object'
      ? item.enrollment.id
      : item.enrollment;

  return students.find((student) =>
    student.enrollments?.some(
      (enrollment) =>
        String(enrollment.id) === String(enrollmentId)
    )
  );
};
const getAttendanceForClass = (item) => {
  const student = getStudentForClass(item);

  if (!student) return null;

  return attendanceRecords.find(
    (record) =>
      String(record.scheduled_class) === String(item.id) &&
      String(record.student) === String(student.id)
  );
};

const getSubjectName = (item) => {
  const enrollment = getEnrollment(item);
  const subject = enrollment?.subject;

  if (typeof subject === 'object' && subject !== null) {
    return subject.name || 'Subject';
  }

  return (
    subjects.find(
      (item) => String(item.id) === String(subject)
    )?.name || 'Subject'
  );
};
   


// Function to determine the status of a class based on its scheduled date and time
 const getClassStatus = (item) => {
  if (item.status === 'completed') {
    return 'Completed';
  }

  const start = new Date(
    `${item.scheduled_date}T${item.start_time}`
  );

  const end = new Date(
    `${item.scheduled_date}T${item.end_time}`
  );

  const now = new Date();

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    return 'Scheduled';
  }

  if (now >= start && now < end) return 'Live';

  if (now >= end) return 'Awaiting Completion';

  return 'Upcoming';
};

// Function to handle marking attendance for a class  
  
const handleMarkAttendance = async (item, status) => {
  try {
    const student = getStudentForClass(item);

    if (!student) {
      alert('Student details not found.');
      return;
    }

    const existingAttendance = getAttendanceForClass(item);

    let response;

    if (existingAttendance) {
      response = await api.patch(
        `attendance/${existingAttendance.id}/`,
        { status }
      );
    } else {
      response = await api.post('attendance/', {
        scheduled_class: item.id,
        student: student.id,
        status: status,
      });
    }

    setAttendanceRecords((previousRecords) => {
      if (existingAttendance) {
        return previousRecords.map((record) =>
          record.id === existingAttendance.id
            ? response.data
            : record
        );
      }

      return [...previousRecords, response.data];
    });

    alert(`Attendance marked as ${status}!`);

  } catch (error) {
    console.log('Attendance error:', error.response?.data);
    alert('Unable to mark attendance. Please try again.');
  }
};

// Function to handle marking a class as completed
const handleCompleteClass = async (classId) => {
  try {
    await api.patch(`classes/${classId}/`, {
      status: 'completed',
    });

    setScheduledClasses((previousClasses) =>
      previousClasses.map((item) =>
        String(item.id) === String(classId)
          ? { ...item, status: 'completed' }
          : item
      )
    );

    alert('Class marked as completed!');
  } catch (error) {
    console.log('Error updating class:', error.response?.data);
    alert('Unable to update class. Please try again.');
  }
};

  const logout = () => {
    if (handleLogout) {
      handleLogout();
    }

    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'My Subjects', icon: '▧' },
    { name: 'Class Schedule', icon: '◷' },
    { name: 'Google Meet Links', icon: '↗' },
    { name: 'Attendance', icon: '✓' },
    { name: 'My Profile', icon: '◉' }
  ];

  const renderEmpty = (message) => (
    <div className="teacher-empty">
      <span className="teacher-empty-icon">◎</span>
      <p>{message}</p>
    </div>
  );

  return (
    <div className="teacher-layout">
      {/* Sidebar */}
      <aside className="teacher-menu">
        <div className="teacher-logo">
          <div className="teacher-logo-icon">T</div>
          <div>
            <h2>Tutas LMS</h2>
            <p>Teacher Portal</p>
          </div>
        </div>

        <p className="teacher-menu-label">WORKSPACE</p>

        <ul className="teacher-nav">
          {menuItems.map((item) => (
            <li key={item.name}>
              <button
                type="button"
                className={
                  activeMenu === item.name ? 'active' : ''
                }
                onClick={() => setActiveMenu(item.name)}
              >
                <span className="teacher-nav-icon">{item.icon}</span>
                <span>{item.name}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="teacher-sidebar-bottom">
          <div className="teacher-sidebar-user">
            <div className="teacher-avatar">
              {teacherName.charAt(0).toUpperCase()}
            </div>
            <div className="teacher-sidebar-user-info">
              <strong>{teacherName}</strong>
              <span>Teacher</span>
            </div>
          </div>

          <button
            type="button"
            className="teacher-logout"
            onClick={logout}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <main className="teacher-content">
        <header className="teacher-topbar">
          <div>
            <p className="teacher-topbar-label">TEACHER WORKSPACE</p>
            <h1>{activeMenu}</h1>
          </div>

          <div className="teacher-topbar-user">
            <div className="teacher-avatar teacher-avatar-large">
              {teacherName.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{teacherName}</strong>
              <span>Teacher Account</span>
            </div>
          </div>
        </header>

        {/* Dashboard overview */}
        {activeMenu === 'Dashboard' && (
          <section>
            <div className="teacher-welcome-banner">
              <div>
                <p>YOUR LEARNING SPACE</p>
                <h2>Welcome back, {teacherName}!</h2>
                <span>
                  Manage your classes, subjects, and teaching schedule
                  from one place.
                </span>
              </div>
              <div className="teacher-welcome-symbol">✦</div>
            </div>

            <div className="teacher-stats">
              
              <div className="teacher-stat-card">
                <div className="teacher-stat-icon purple">▧</div>
                <p>My Subjects</p>
                <h2>{teacherSubjects.length}</h2>
              </div>

              <div className="teacher-stat-card">
                <div className="teacher-stat-icon orange">◷</div>
                <p>My Scheduled Classes</p>
                <h2>{myClasses.length}</h2>
              </div>
            </div>

            <div className="teacher-section-heading">
              <div>
                <h2>Upcoming & Recent Classes</h2>
                <p>Your assigned teaching schedule</p>
              </div>
              <button
                type="button"
                className="teacher-text-button"
                onClick={() => setActiveMenu('Class Schedule')}
              >
                View Schedule →
              </button>
            </div>

            {myClasses.length === 0 ? (
              renderEmpty('No classes assigned to you yet.')
            ) : (
              <div className="teacher-card-list">
                {myClasses.slice(0, 3).map((item) => (
                  <div className="teacher-class-card" key={item.id}>
                    <div className="teacher-class-icon">▦</div>
                    <div className="teacher-class-details">
                      <h3>{getSubjectName(item)}</h3>
                      
                      <span>
                        {item.scheduled_date || 'Date not set'} ·{' '}
                        {item.start_time || 'Time not set'}
                      </span>
                    </div>
                    <span
                      className={`teacher-status ${getClassStatus(item)
                        .toLowerCase()
                        .replace(/\s+/g, '-')}`}
                    >
                      {getClassStatus(item)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

       
        {/* My Subjects */}
        {activeMenu === 'My Subjects' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>My Subjects</h2>
                <p>Subjects assigned to your teacher account</p>
              </div>
            </div>

            {teacherSubjects.length === 0 ? (
              renderEmpty('No subjects assigned to your account yet.')
            ) : (
              <div className="teacher-grid">
                {teacherSubjects.map((subject, index) => (
                  <div className="teacher-info-card" key={index}>
                    <div className="teacher-card-top-icon">▧</div>
                    <h3>{subject}</h3>
                    <p>Assigned teaching subject</p>
                    <button
                    className='teacher-view-button'
                      onClick={() => setSelectedSubject(subject)}>
                        View students
                    </button>
                  </div>
                ))}

              </div>
            )}
            {selectedSubject && (
                <div className="teacher-student-list">
                  <h3>
                    {selectedSubject} Students (
                    {students.filter((student) =>
                      student.enrollments?.some((enrollment) =>
                        String(enrollment.subject) ===
                          String(subjects.find((sub) => sub.name === selectedSubject)?.id) &&
                        String(enrollment.teacher) === String(teacher.id) &&
                        enrollment.is_active
                      )
                    ).length}
                    )
                  </h3>

                  {students
                    .filter((student) =>
                        student.enrollments?.some((enrollment) => {
                          const selectedSubjectData = subjects.find(
                            (item) => item.name === selectedSubject
                          );

                          return (
                            String(enrollment.subject) === String(selectedSubjectData?.id) &&
                            String(enrollment.teacher) === String(teacher.id) &&
                            enrollment.is_active
                          );
                        })
                      )
                    .map((student) => {
                  const enrollment = student.enrollments.find((item) =>
                    String(item.subject) ===
                      String(subjects.find((sub) => sub.name === selectedSubject)?.id) &&
                    String(item.teacher) === String(teacher.id) &&
                    item.is_active
                  );

                  const studentClasses = scheduledClasses.filter((item) => {
                    const enrollmentId =
                      typeof item.enrollment === 'object'
                        ? item.enrollment.id
                        : item.enrollment;

                    return String(enrollmentId) === String(enrollment?.id);
                  });

                  const classIds = studentClasses.map((item) => String(item.id));

                  const studentAttendance = attendanceRecords.filter((record) => {
                    const classId =
                      typeof record.scheduled_class === 'object'
                        ? record.scheduled_class.id
                        : record.scheduled_class;

                    return (
                      classIds.includes(String(classId)) &&
                      String(record.student) === String(student.id)
                    );
                  });

                  const presentCount = studentAttendance.filter(
                    (record) => record.status === 'present'
                  ).length;

                  const absentCount = studentAttendance.filter(
                    (record) => record.status === 'absent'
                  ).length;

                  return (
                    <div key={student.id} className="teacher-info-card">
                      <h4>{student.name}</h4>
                      <p>Present: {presentCount} days</p>
                      <p>Absent: {absentCount} days</p>
                    </div>
                  );
                })}
                </div>
              )}
             </section>
        )}

        {/* Class Schedule */}
        {activeMenu === 'Class Schedule' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>Class Schedule</h2>
                <p>Check your classes and join when they are live</p>
              </div>
            </div>

            {myClasses.length === 0 ? (
              renderEmpty('No classes scheduled for your account yet.')
            ) : (
              <div className="teacher-card-list">
                {myClasses.map((item) => {
                  const status = getClassStatus(item);

                  return (
                    <div className="teacher-schedule-card" key={item.id}>
                      <div className="teacher-schedule-heading">
                        <div>
                          <h3>{getSubjectName(item)}</h3>
                                                </div>
                        <span
                          className={`teacher-status ${status
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                        >
                          {status}
                        </span>
                      </div>

                      <div className="teacher-schedule-info">
                        <span>📅 {item.scheduled_date || 'Date not set'}</span>
                        <span>
                          ◷ {item.start_time || '--'} – {item.end_time || '--'}
                        </span>
                      </div>

                      <div className="teacher-schedule-actions">
                  <button
                    type="button"
                    className="teacher-join-button"
                    disabled={
                      status !== 'Live' || !item.meet_link
                    }
                    onClick={() =>
                      window.open(
                        item.meet_link,
                        '_blank',
                        'noopener,noreferrer'
                      )
                    }
                  >
                    Join Class →
                  </button>

                  {status === 'Awaiting Completion' && (
                    <button
                      type="button"
                      className="teacher-complete-button"
                      onClick={() =>  handleCompleteClass(item.id)}
                    >
                      Mark as Completed
                    </button>
                  )}

                  {status === 'Completed' && (
                    <span className="completed-label">
                      ✓ Completed
                    </span>
                  )}
                </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Google Meet Links */}
        {activeMenu === 'Google Meet Links' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>Google Meet Links</h2>
                <p>Open the meeting link for your scheduled classes</p>
              </div>
            </div>

            {myClasses.length === 0 ? (
              renderEmpty('No class meeting links available yet.')
            ) : (
              <div className="teacher-card-list">
                {myClasses.map((item) => (
                  <div className="teacher-class-card" key={item.id}>
                    <div className="teacher-class-icon">↗</div>
                    <div className="teacher-class-details">
                      <h3>{getSubjectName(item)}</h3>
                      
                      <span>
                        {item.scheduled_date || 'Date not set'} ·{' '}
                        {item.start_time || 'Time not set'}
                      </span>
                    </div>

                    {item.meet_link ? (
                      <a
                        className="teacher-meet-link"
                        href={item.meet_link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Meet ↗
                      </a>
                    ) : (
                      <span className="teacher-no-link">
                        No link added
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Attendance */}
          {activeMenu === 'Attendance' && (
            <section className="teacher-section">
              <div className="teacher-section-heading">
                <div>
                  <h2>Student Attendance</h2>
                  <p>Mark attendance for your scheduled classes</p>
                </div>
              </div>

              {myClasses.length === 0 ? (
                renderEmpty('No classes available for attendance.')
              ) : (
                <div className="teacher-card-list">
                  {myClasses.map((item) => {
                    const student = getStudentForClass(item);
                    const attendance = getAttendanceForClass(item);

                    return (
                      <div className="teacher-schedule-card" key={item.id}>
                        <div className="teacher-schedule-heading">
                          <div>
                            <h3>{getSubjectName(item)}</h3>
                            <p>
                              Student: {student?.name || 'Student not found'}
                            </p>
                          </div>

                          <span>
                            {attendance
                              ? attendance.status.toUpperCase()
                              : 'Not Marked'}
                          </span>
                        </div>

                        <div className="teacher-schedule-info">
                          <span>📅 {item.scheduled_date}</span>
                          <span>
                            ◷ {item.start_time} – {item.end_time}
                          </span>
                        </div>

                        <div className="teacher-schedule-actions">
                          <button
                            type="button"
                            className="teacher-join-button"
                            disabled={!student}
                            onClick={() =>
                              handleMarkAttendance(item, 'present')
                            }
                          >
                            Present
                          </button>

                          <button
                            type="button"
                            className="teacher-absent-button"
                            style={{ marginLeft: '10px' }}
                            disabled={!student}
                            onClick={() =>
                              handleMarkAttendance(item, 'absent')
                            }
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

        {/* My Profile */}
        {activeMenu === 'My Profile' && (
          <section className="teacher-section">
            <div className="teacher-profile-banner">
              <div className="teacher-profile-avatar">
                {teacherName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2>{teacherName}</h2>
                <p>Teacher · Tutas Learning Management System</p>
                <span>Teacher Account</span>
              </div>
            </div>

            <div className="teacher-profile-panel">
              <h3>Personal Information</h3>
              <div className="teacher-profile-grid">
                <div>
                  <span>Full Name</span>
                  <strong>{teacherName}</strong>
                </div>
                <div>
                  <span>Email Address</span>
                  <strong>{teacherEmail}</strong>
                </div>
                <div>
                  <span>Role</span>
                  <strong>Teacher</strong>
                </div>
                <div>
                  <span>Assigned Subjects</span>
                  <strong>{teacherSubjects.length}</strong>
                </div>
              </div>
            </div>

            <div className="teacher-profile-panel">
              <h3>My Subjects</h3>
              {teacherSubjects.length === 0 ? (
                <p>No subjects assigned yet.</p>
              ) : (
                <div className="teacher-subject-tags">
                  {teacherSubjects.map((subject, index) => (
                    <span key={index}>{subject}</span>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="teacher-profile-logout"
              onClick={logout}
            >
              ↪ Logout from account
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default TeacherDashboard;