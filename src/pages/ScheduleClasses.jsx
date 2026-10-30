import React, { useState } from 'react';

function ScheduleClasses({ student, teachers, subjects, onAddSession }) {
  const [showForm, setShowForm] = useState(false);

  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [sessionCount, setSessionCount] = useState('1');
  const [googleMeetLink, setGoogleMeetLink] = useState('');

  const [sessionSchedules, setSessionSchedules] = useState({
    selectedDays: [],
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
  });

  const [error, setError] = useState('');

  const resetForm = () => {
    setSelectedSubject('');
    setSelectedTeacher('');
    setSessionCount('1');
    setGoogleMeetLink('');

    setSessionSchedules({
      selectedDays: [],
      startDate: '',
      endDate: '',
      startTime: '',
      endTime: '',
    });

    setError('');
  };

  const handleScheduleClass = (e) => {
    e.preventDefault();

    if (!selectedTeacher || !selectedSubject) {
      setError('Please select a teacher and subject.');
      return;
    }

    if (sessionSchedules.selectedDays.length === 0) {
      setError('Please select at least one tuition day.');
      return;
    }

    if (sessionSchedules.endDate < sessionSchedules.startDate) {
      setError('Ending date cannot be before starting date.');
      return;
    }

    if (sessionSchedules.endTime <= sessionSchedules.startTime) {
      setError('End time must be later than start time.');
      return;
    }

    const newSession = {
      id: Date.now(),
      studentId: student.id,
      studentName: student.name,
      subject: selectedSubject,
      teacher: selectedTeacher,
      sessionCount: Number(sessionCount),
      attendedSessions: 0,
      googleMeetLink,
      date: sessionSchedules.startDate,
      time: sessionSchedules.startTime,
      endTime: sessionSchedules.endTime,
      sessions: {
        ...sessionSchedules,
      },
    };

    onAddSession(newSession);

    resetForm();
    setShowForm(false);
  };

  return (
    <div className="student-session-manager">
      <button
        type="button"
        className="add-student-btn"
        onClick={() => {
          setError('');
          setShowForm((previous) => !previous);
        }}
      >
        {showForm ? 'Cancel' : '+ Add Session'}
      </button>

      {showForm && (
        <div className="student-form-overlay">
          <div className="student-form-card">
            <h2>Add Tuition Session</h2>
            <p>
              Student: <strong>{student.name}</strong>
            </p>

            <form onSubmit={handleScheduleClass}>
              <label>Select Teacher</label>
              <select
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                required
              >
                <option value="">Choose a teacher</option>

                {teachers.map((teacher) => (
                  <option key={teacher.id} value={String(teacher.id)}>
                    {teacher.name}
                  </option>
                ))}
              </select>

              <label>Select Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                required
              >
                <option value="">Choose a subject</option>

                {subjects
                  .filter((subject) => {
                    const teacher = teachers.find(
                      (item) =>
                        String(item.id) === String(selectedTeacher)
                    );

                    return (
                      !selectedTeacher ||
                      (teacher?.subjects || []).some((item) =>
                        String(
                          typeof item === 'object' ? item.name : item
                        ) === String(subject.name)
                      )
                    );
                  })
                  .map((subject) => (
                    <option key={subject.id} value={subject.name}>
                      {subject.name}
                    </option>
                  ))}
              </select>

              <label>Number of Sessions</label>
              <input
                type="number"
                min="1"
                value={sessionCount}
                onChange={(e) => setSessionCount(e.target.value)}
                required
              />

              <label>Tuition Days</label>

              {[
                'Monday',
                'Tuesday',
                'Wednesday',
                'Thursday',
                'Friday',
                'Saturday',
                'Sunday',
              ].map((day) => (
                <label key={day} className="subject-checkbox">
                  <input
                    type="checkbox"
                    checked={sessionSchedules.selectedDays.includes(day)}
                    onChange={(e) => {
                      setSessionSchedules((previous) => ({
                        ...previous,
                        selectedDays: e.target.checked
                          ? [...previous.selectedDays, day]
                          : previous.selectedDays.filter(
                              (item) => item !== day
                            ),
                      }));
                    }}
                  />
                  {day}
                </label>
              ))}

              <label>Starting Date</label>
              <input
                type="date"
                value={sessionSchedules.startDate}
                onChange={(e) =>
                  setSessionSchedules((previous) => ({
                    ...previous,
                    startDate: e.target.value,
                  }))
                }
                required
              />

              <label>Ending Date</label>
              <input
                type="date"
                min={sessionSchedules.startDate || undefined}
                value={sessionSchedules.endDate}
                onChange={(e) =>
                  setSessionSchedules((previous) => ({
                    ...previous,
                    endDate: e.target.value,
                  }))
                }
                required
              />

              <label>Start Time</label>
              <input
                type="time"
                value={sessionSchedules.startTime}
                onChange={(e) =>
                  setSessionSchedules((previous) => ({
                    ...previous,
                    startTime: e.target.value,
                  }))
                }
                required
              />

              <label>End Time</label>
              <input
                type="time"
                value={sessionSchedules.endTime}
                onChange={(e) =>
                  setSessionSchedules((previous) => ({
                    ...previous,
                    endTime: e.target.value,
                  }))
                }
                required
              />

              <label>Google Meet Link (optional)</label>
              <input
                type="url"
                placeholder="Paste Google Meet link"
                value={googleMeetLink}
                onChange={(e) => setGoogleMeetLink(e.target.value)}
              />

              {error && <p className="session-error">{error}</p>}

              <div className="student-form-actions">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                >
                  Cancel
                </button>

                <button type="submit">Save Session</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ScheduleClasses;