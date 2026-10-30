import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ScheduleClasses from './ScheduleClasses';
import './StudentProfile.css';

function StudentProfile({
  students,
  teachers,
  subjects,
  onAddSession,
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
            Class: {student.studentClass || student.class || '—'}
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
            <strong>WhatsApp:</strong> {student.whatsapp || '—'}
          </p>

          <p>
            <strong>Alternative Mobile:</strong>{' '}
            {student.alternativeMobile || '—'}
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

              return (
                <article
                  className="profile-tuition-card"
                  key={enrollment.id}
                >
                  <h3>
                    {typeof enrollment.subject === 'object'
                      ? enrollment.subject?.name || 'Subject'
                      : enrollment.subject || 'Subject'}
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
                    {enrollment.sessions?.selectedDays?.join(', ') || '—'}
                  </p>

                  <p>
                    <strong>Starting Date:</strong>{' '}
                    {enrollment.sessions?.startDate || '—'}
                  </p>

                  <p>
                    <strong>Ending Date:</strong>{' '}
                    {enrollment.sessions?.endDate || '—'}
                  </p>

                  <p>
                    <strong>Time:</strong>{' '}
                    {enrollment.sessions?.startTime || '—'}
                    {' – '}
                    {enrollment.sessions?.endTime || '—'}
                  </p>

                  <p>
                    <strong>Google Meet:</strong>{' '}
                    {enrollment.googleMeetLink ? (
                      <a
                        href={enrollment.googleMeetLink}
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