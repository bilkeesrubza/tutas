import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './TeacherDashboard.css';

function TeacherDashboard({
  batches = [],
  scheduledClasses = [],
  setScheduledClasses =[],
  teachers = [],
  currentUser,
  handleLogout
}) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const navigate = useNavigate();

  // Find the logged-in teacher, rather than always using teachers[0]
  const teacher =
    currentUser ||
    teachers[0] ||
    {};

  const teacherName = teacher.name || 'Teacher';
  const teacherEmail = teacher.email || 'No email available';
  const teacherSubjects = Array.isArray(teacher.subjects)
    ? teacher.subjects
    : [];

  // Filter classes belonging to this teacher
  const myClasses = scheduledClasses.filter(
  (item) => String(item.teacher) === String(teacher.id)
);

  const getClassStatus = (item) => {
  if (item.status === 'Completed') {
    return 'Completed';
  }

  if (!item.date || !item.time || !item.endTime) {
    return item.status || 'Scheduled';
  }

  const start = new Date(`${item.date}T${item.time}`);
  const end = new Date(`${item.date}T${item.endTime}`);
  const now = new Date();

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return item.status || 'Scheduled';
  }

  if (now >= start && now < end) return 'Live';

  if (now >= end) return 'Awaiting Completion';

  return 'Upcoming';
};
  
const handleCompleteClass = (classId) => {
  setScheduledClasses((previousClasses) =>
    previousClasses.map((item) =>
      item.id === classId
        ? { ...item, status: 'Completed' }
        : item
    )
  );
};

  const logout = () => {
    if (handleLogout) {
      handleLogout();
    }

    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'My Batches', icon: '▤' },
    { name: 'My Subjects', icon: '▧' },
    { name: 'Class Schedule', icon: '◷' },
    { name: 'Google Meet Links', icon: '↗' },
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
                <div className="teacher-stat-icon blue">▤</div>
                <p>Available Batches</p>
                <h2>{batches.length}</h2>
              </div>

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
                      <h3>{item.subject}</h3>
                      <p>{item.batch}</p>
                      <span>
                        {item.date || 'Date not set'} ·{' '}
                        {item.time || 'Time not set'}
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

        {/* My Batches */}
        {activeMenu === 'My Batches' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>My Batches</h2>
                <p>View available batches and academic years</p>
              </div>
            </div>

            {batches.length === 0 ? (
              renderEmpty('No batches available yet.')
            ) : (
              <div className="teacher-grid">
                {batches.map((batch) => (
                  <div className="teacher-info-card" key={batch.id}>
                    <div className="teacher-card-top-icon">▤</div>
                    <h3>{batch.name}</h3>
                    <p>
                      Academic Year: {batch.academicYear || 'Not set'}
                    </p>
                    {Array.isArray(batch.subjects) &&
                      batch.subjects.length > 0 && (
                        <div className="teacher-subject-tags">
                          {batch.subjects.map((subject, index) => (
                            <span key={index}>{subject}</span>
                          ))}
                        </div>
                      )}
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
                  </div>
                ))}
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
                          <h3>{item.subject}</h3>
                          <p>Batch: {item.batch}</p>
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
                        <span>📅 {item.date || 'Date not set'}</span>
                        <span>
                          ◷ {item.time || '--'} – {item.endTime || '--'}
                        </span>
                      </div>

                      <div className="teacher-schedule-actions">
                  <button
                    type="button"
                    className="teacher-join-button"
                    disabled={
                      status !== 'Live' || !item.googleMeetLink
                    }
                    onClick={() =>
                      window.open(
                        item.googleMeetLink,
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
                      onClick={() => handleCompleteClass(item.id)}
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
                      <h3>{item.subject}</h3>
                      <p>Batch: {item.batch}</p>
                      <span>
                        {item.date || 'Date not set'} ·{' '}
                        {item.time || 'Time not set'}
                      </span>
                    </div>

                    {item.googleMeetLink ? (
                      <a
                        className="teacher-meet-link"
                        href={item.googleMeetLink}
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