import { useState } from 'react';
import './StudentDashboard.css';
import { useNavigate } from 'react-router-dom';

function StudentDashboard({
  students = [],
  scheduledClasses = [],
  teachers = [],
  currentUser,
  handleLogout,
}) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const navigate = useNavigate();

  // Find the actual registered student
  const student =
    students.find(
      (item) =>
        item.email?.toLowerCase() ===
        currentUser?.email?.toLowerCase()
    ) || currentUser;

  // Each student can have multiple tuition enrollments
  const enrollments = student?.enrollments || [];

  const logout = () => {
    handleLogout();
    navigate('/login');
  };

  const getSubjectName = (enrollment) => {
    const subject = enrollment.subject;

    if (typeof subject === 'object' && subject !== null) {
      return subject.name || 'Subject';
    }

    return (
      teachers
        .flatMap((teacher) => teacher.subjects || [])
        .find(
          (item) =>
            typeof item === 'object' &&
            String(item.id) === String(subject)
        )?.name ||
      subject ||
      'Subject'
    );
  };

  const getTeacherName = (enrollment) => {
    const teacher = teachers.find(
      (item) =>
        String(item.id) === String(enrollment.teacher)
    );

    return (
      teacher?.name ||
      (typeof enrollment.teacher === 'string'
        ? enrollment.teacher
        : 'Not assigned')
    );
  };

  // Only show classes explicitly linked to this student
  const myClasses = scheduledClasses.filter((item) => {
    const matchesStudent =
      String(item.studentId) === String(student?.id) ||
      item.studentEmail?.toLowerCase() ===
        student?.email?.toLowerCase() ||
      (item.studentIds || []).some(
        (id) => String(id) === String(student?.id)
      ) ||
      enrollments.some(
        (enrollment) =>
          String(item.enrollmentId) === String(enrollment.id)
      );

    return matchesStudent && student?.id != null;
  });

  const completedClasses = myClasses.filter(
    (item) => item.status === 'Completed'
  );

  const upcomingClasses = myClasses.filter(
    (item) => item.status !== 'Completed'
  );

  const totalAllowedSessions = enrollments.reduce(
    (total, enrollment) =>
      total + Number(enrollment.sessionCount || 0),
    0
  );

  const totalAttendedSessions = enrollments.reduce(
    (total, enrollment) =>
      total + Number(enrollment.attendedSessions || 0),
    0
  );

  const remainingSessions = Math.max(
    0,
    totalAllowedSessions - totalAttendedSessions
  );

  const progressPercentage =
    totalAllowedSessions > 0
      ? Math.min(
          100,
          Math.round(
            (totalAttendedSessions / totalAllowedSessions) * 100
          )
        )
      : 0;

  const canJoinClass = (item) => {
    if (!item.date || !item.time || !item.endTime) {
      return false;
    }

    const now = new Date();
    const classStart = new Date(`${item.date}T${item.time}`);
    const classEnd = new Date(`${item.date}T${item.endTime}`);

    return (
      now >= classStart &&
      now <= classEnd &&
      item.status !== 'Completed'
    );
  };

  const menuItems = [
    'Dashboard',
    'My Subjects',
    'Upcoming Classes',
    'Join Class',
    'Class History',
    'My Progress',
    'My Profile',
  ];

  return (
    <div className="student-dashboard">
      <aside className="student-sidebar">
        <h2>Tutas LMS</h2>
        <p className="student-role">Student Panel</p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item}
              className={
                activeMenu === item
                  ? 'student-menu active'
                  : 'student-menu'
              }
              onClick={() => setActiveMenu(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="student-main">
        <header className="student-header">
          <div className="student-welcome">
            <img
              src={student?.profilePic || '/default-profile.png'}
              alt="Student Profile"
              className="student-avatar"
            />

            <div>
              <h1>{activeMenu}</h1>
              <p>Welcome, {student?.name || 'Student'}</p>
            </div>
          </div>

          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </header>

        {!student ? (
          <section className="student-content">
            <p>
              Student profile not found. Please log in with your
              registered student account.
            </p>
          </section>
        ) : (
          <>
            {/* Dashboard */}
            {activeMenu === 'Dashboard' && (
              <section className="student-content">
                <h2>My Learning</h2>

                <div className="student-cards">
                  <div className="student-card">
                    <h3>My Subjects</h3>
                    <h2>{enrollments.length}</h2>
                  </div>

                  <div className="student-card">
                    <h3>Upcoming Sessions</h3>
                    <h2>{upcomingClasses.length}</h2>
                  </div>

                  <div className="student-card">
                    <h3>Completed Classes</h3>
                    <h2>{completedClasses.length}</h2>
                  </div>

                  <div className="student-card">
                    <h3>Remaining Sessions</h3>
                    <h2>{remainingSessions}</h2>
                  </div>
                </div>

                <div className="student-card">
                  <h3>Overall Progress</h3>
                  <h2>{progressPercentage}%</h2>

                  <progress
                    value={progressPercentage}
                    max="100"
                    style={{ width: '100%' }}
                  />

                  <p>
                    {totalAttendedSessions} of{' '}
                    {totalAllowedSessions} sessions attended
                  </p>
                </div>

                <h2>My Tuition Subjects</h2>

                {enrollments.length > 0 ? (
                  <div className="student-cards">
                    {enrollments.map((enrollment) => {
                      const total = Number(
                        enrollment.sessionCount || 0
                      );
                      const attended = Number(
                        enrollment.attendedSessions || 0
                      );
                      const remaining = Math.max(
                        0,
                        total - attended
                      );
                      const progress =
                        total > 0
                          ? Math.min(
                              100,
                              Math.round((attended / total) * 100)
                            )
                          : 0;

                      return (
                        <div
                          className="student-card"
                          key={enrollment.id}
                        >
                          <h3>{getSubjectName(enrollment)}</h3>
                          <p>
                            <strong>Teacher:</strong>{' '}
                            {getTeacherName(enrollment)}
                          </p>
                          <p>
                            <strong>Total Sessions:</strong> {total}
                          </p>
                          <p>
                            <strong>Completed:</strong> {attended}
                          </p>
                          <p>
                            <strong>Remaining:</strong> {remaining}
                          </p>

                          <progress
                            value={progress}
                            max="100"
                            style={{ width: '100%' }}
                          />
                          <p>{progress}% completed</p>

                          <p>
                            <strong>Days:</strong>{' '}
                            {enrollment.sessions?.selectedDays?.join(
                              ', '
                            ) || 'Not scheduled'}
                          </p>
                          <p>
                            <strong>Time:</strong>{' '}
                            {enrollment.sessions?.startTime || '—'}
                            {' – '}
                            {enrollment.sessions?.endTime || '—'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p>No tuition sessions have been assigned yet.</p>
                )}
              </section>
            )}

            {/* My Subjects */}
            {activeMenu === 'My Subjects' && (
              <section className="student-content">
                <h2>My Tuition Subjects</h2>

                {enrollments.length > 0 ? (
                  <div className="student-cards">
                    {enrollments.map((enrollment) => (
                      <div
                        className="student-card"
                        key={enrollment.id}
                      >
                        <h3>{getSubjectName(enrollment)}</h3>
                        <p>
                          <strong>Teacher:</strong>{' '}
                          {getTeacherName(enrollment)}
                        </p>
                        <p>
                          <strong>Total Sessions:</strong>{' '}
                          {enrollment.sessionCount || 0}
                        </p>
                        <p>
                          <strong>Attended:</strong>{' '}
                          {enrollment.attendedSessions || 0}
                        </p>
                        <p>
                          <strong>Remaining:</strong>{' '}
                          {Math.max(
                            0,
                            Number(enrollment.sessionCount || 0) -
                              Number(enrollment.attendedSessions || 0)
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No subjects assigned yet.</p>
                )}
              </section>
            )}

            {/* Upcoming Classes */}
            {activeMenu === 'Upcoming Classes' && (
              <section className="student-content">
                <h2>Upcoming Classes</h2>

                {upcomingClasses.length > 0 ? (
                  <div className="student-cards">
                    {upcomingClasses.map((item) => (
                      <div className="student-card" key={item.id}>
                        <h3>{item.subject}</h3>
                        <p>
                          <strong>Date:</strong> {item.date}
                        </p>
                        <p>
                          <strong>Time:</strong> {item.time} –{' '}
                          {item.endTime}
                        </p>
                        <p>
                          <strong>Status:</strong> {item.status}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No upcoming classes scheduled yet.</p>
                )}
              </section>
            )}

            {/* Join Class */}
            {activeMenu === 'Join Class' && (
              <section className="student-content">
                <h2>Join Class</h2>

                {upcomingClasses.length > 0 ? (
                  <div className="student-cards">
                    {upcomingClasses.map((item) => (
                      <div className="student-card" key={item.id}>
                        <h3>{item.subject}</h3>
                        <p>
                          <strong>Date:</strong> {item.date}
                        </p>
                        <p>
                          <strong>Time:</strong> {item.time} –{' '}
                          {item.endTime}
                        </p>

                        {canJoinClass(item) && item.googleMeetLink ? (
                          <a
                            href={item.googleMeetLink}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <button type="button">
                              Join Class
                            </button>
                          </a>
                        ) : (
                          <button type="button" disabled>
                            Not Available Yet
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No classes available to join.</p>
                )}
              </section>
            )}

            {/* Class History */}
            {activeMenu === 'Class History' && (
              <section className="student-content">
                <h2>Class History</h2>

                {completedClasses.length > 0 ? (
                  <div className="student-cards">
                    {completedClasses.map((item) => (
                      <div className="student-card" key={item.id}>
                        <h3>{item.subject}</h3>
                        <p>
                          <strong>Date:</strong> {item.date}
                        </p>
                        <p>
                          <strong>Time:</strong> {item.time} –{' '}
                          {item.endTime}
                        </p>
                        <p>
                          <strong>Status:</strong> {item.status}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No completed classes yet.</p>
                )}
              </section>
            )}

            {/* My Progress */}
            {activeMenu === 'My Progress' && (
              <section className="student-content">
                <h2>My Progress</h2>

                <div className="student-cards">
                  <div className="student-card">
                    <h3>Total Allowed Sessions</h3>
                    <h2>{totalAllowedSessions}</h2>
                  </div>

                  <div className="student-card">
                    <h3>Attended Sessions</h3>
                    <h2>{totalAttendedSessions}</h2>
                  </div>

                  <div className="student-card">
                    <h3>Remaining Sessions</h3>
                    <h2>{remainingSessions}</h2>
                  </div>

                  <div className="student-card">
                    <h3>Overall Progress</h3>
                    <h2>{progressPercentage}%</h2>
                    <progress
                      value={progressPercentage}
                      max="100"
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <h2>Subject Progress</h2>

                <div className="student-cards">
                  {enrollments.map((enrollment) => {
                    const total = Number(
                      enrollment.sessionCount || 0
                    );
                    const attended = Number(
                      enrollment.attendedSessions || 0
                    );
                    const progress =
                      total > 0
                        ? Math.min(
                            100,
                            Math.round((attended / total) * 100)
                          )
                        : 0;

                    return (
                      <div
                        className="student-card"
                        key={enrollment.id}
                      >
                        <h3>{getSubjectName(enrollment)}</h3>
                        <p>
                          {attended} of {total} sessions attended
                        </p>
                        <progress
                          value={progress}
                          max="100"
                          style={{ width: '100%' }}
                        />
                        <p>{progress}% completed</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* My Profile */}
            {activeMenu === 'My Profile' && (
              <section className="student-content">
                <div className="student-card">
                  <h2>My Profile</h2>

                  <p>
                    <strong>Name:</strong> {student.name || '—'}
                  </p>
                  <p>
                    <strong>Class:</strong>{' '}
                    {student.studentClass || student.class || '—'}
                  </p>
                  <p>
                    <strong>Age:</strong> {student.age || '—'}
                  </p>
                  <p>
                    <strong>WhatsApp:</strong>{' '}
                    {student.whatsapp || '—'}
                  </p>
                  <p>
                    <strong>Alternative Mobile:</strong>{' '}
                    {student.alternativeMobile || '—'}
                  </p>
                  <p>
                    <strong>Address:</strong>{' '}
                    {student.address || '—'}
                  </p>
                  <p>
                    <strong>Email:</strong> {student.email || '—'}
                  </p>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default StudentDashboard;