import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ScheduleClasses from './ScheduleClasses';
import './StudentProfile.css';

function StudentProfile({
  students,
  teachers,
  subjects,
  onAddSession,
  scheduledClasses
}) {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const student = students.find(
    (item) => String(item.id) === String(studentId)
  );

  if (!student) {
    return (
      <div className="student-profile-page">
        <button type="button" onClick={() => navigate(-1)}>
          ← Back to Students
        </button>
        <h2>Student not found</h2>
        <p>Please return to the student list and select a student.</p>
      </div>
    );
  }

  const enrollments = student.enrollments || [];


  return (
    <div className="student-profile-page">
      <button
        type="button"
        className="profile-back-button"
        onClick={() => navigate(-1)}
      >
        ← Back to Students
      </button>

      <div className="student-profile-header">
        <div>
          <h1>{student.name}</h1>
          <p>
            Class: {student.student_class || student.class || '—'}
          </p>
          <p>Age: {student.age || '—'}</p>
        </div>

        <div className="profile-schedule-button">
          <ScheduleClasses
            student={student}
            teachers={teachers}
            subjects={subjects}
            onAddSession={onAddSession}
          />
        </div>
      </div>

      <section className="student-profile-details">
        <h2>Student Details</h2>

        <div className="profile-details-grid">
          <p>
            <strong>WhatsApp:</strong> {student.whatsapp_number || '—'}
          </p>

          <p>
            <strong>Alternative Mobile:</strong>{' '}
            {student.alternative_mobile || '—'}
          </p>

          <p>
            <strong>Email:</strong> {student.email || '—'}
          </p>

          <p>
            <strong>Address:</strong> {student.address || '—'}
          </p>
          <p>password:{student.password}</p>
        </div>
      </section>

      <section className="student-profile-sessions">
        <h2>Tuition &amp; Sessions</h2>

        {enrollments.length === 0 ? (
          <p>No tuition sessions have been added for this student yet.</p>
        ) : (
          <div className="profile-tuition-grid">
            {enrollments.map((enrollment) => {
              const teacher = teachers.find(
                (item) =>
                  String(item.id) === String(enrollment.teacher)
              );

              const total = Number(enrollment.sessionCount || 0);
              const attended = Number(
                enrollment.attendedSessions || 0
              );
             const enrollmentClasses = scheduledClasses.filter(
                      (item) =>
                        String(
                          typeof item.enrollment === 'object'
                            ? item.enrollment.id
                            : item.enrollment
                        ) === String(enrollment.id)
                    );
              return (
                <article
                  className="profile-tuition-card"
                  key={enrollment.id}
                >
                  <h3>
                     {subjects.find(
                       (item) => String(item.id) === String(enrollment.subject)
                       )?.name || 'Subject'}
                  </h3>

                  <p>
                    <strong>Teacher:</strong>{' '}
                    {teacher?.name || '—'}
                  </p>

                  <p>
                    <strong>Total Sessions:</strong> {total}
                  </p>

                  <p>
                    <strong>Attended Sessions:</strong> {attended}
                  </p>

                  <p>
                    <strong>Remaining Sessions:</strong>{' '}
                    {Math.max(0, total - attended)}
                  </p>

                 <p>
                        <strong>Tuition Days:</strong>{' '}
                        {enrollmentClasses.length > 0
                          ? [...new Set(
                              enrollmentClasses.map((item) =>
                                new Date(item.scheduled_date + 'T00:00:00').toLocaleDateString(
                                  'en-US',
                                  { weekday: 'long' }
                                )
                              )
                            )].join(', ')
                          : '—'}
                      </p>

                      <p>
                        <strong>Starting Date:</strong>{' '}
                        {enrollmentClasses.length > 0
                          ? enrollmentClasses[0].scheduled_date
                          : '—'}
                      </p>

                      <p>
                        <strong>Ending Date:</strong>{' '}
                        {enrollmentClasses.length > 0
                          ? enrollmentClasses[enrollmentClasses.length - 1].scheduled_date
                          : '—'}
                      </p>

                      <p>
                        <strong>Time:</strong>{' '}
                        {enrollmentClasses.length > 0
                          ? `${new Date(`1970-01-01T${enrollmentClasses[0].start_time}`).toLocaleTimeString('en-IN', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true
                            })} – ${new Date(`1970-01-01T${enrollmentClasses[0].end_time}`).toLocaleTimeString('en-IN', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true
                            })}`
                          : '—'}
                      </p>

                  <p>
                  <strong>Google Meet:</strong>{' '}
                  {enrollmentClasses[0]?.meet_link ? (
                    <a
                      href={enrollmentClasses[0].meet_link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Meet Link
                    </a>
                  ) : (
                    'Not added'
                  )}
                </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentProfile;