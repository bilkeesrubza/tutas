import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function Login({ students = [], teachers = [], setCurrentUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');

    // Temporary admin login for frontend testing
    if (
      role === 'admin' &&
      email === 'admin@tutas.com' &&
      password === 'Admin@123'
    ) {
      setCurrentUser({
        name: 'Admin',
        email,
        role: 'admin'
      });

      navigate('/admin-dashboard');
      return;
    }

    // Find the registered student or teacher
    const accounts = role === 'student' ? students : teachers;

    const account = accounts.find(
      (person) =>
        person.email?.toLowerCase() === email.trim().toLowerCase() &&
        person.password === password
    );

    if (!account) {
      setError('Invalid email or password.');
      return;
    }

    setCurrentUser({
      ...account,
      role
    });

    navigate(`/${role}-dashboard`);
  };
return (
  <div className="login-page">
    {/* Left side - App information */}
    <div className="login-welcome">
      <div className="login-brand">
        <div className="login-brand-icon">T</div>
        <span>Tutas LMS</span>
      </div>

      <p className="login-label">LEARNING MANAGEMENT SYSTEM</p>

      <h1>
        Learn Today.
        <br />
        Lead Tomorrow.
      </h1>

      <p className="login-description">
        Welcome to Tutas LMS. Your learning journey starts here.
        Connect with teachers, explore your courses, and manage
        your classes in one place.
      </p>

      <div className="login-features">
        <p>✓ Easy access to your classes</p>
        <p>✓ Connect with your teachers</p>
        <p>✓ Track your learning journey</p>
      </div>
    </div>

    {/* Right side - Login form */}
    <div className="login-card">
      <h2>Welcome Back!</h2>
      <p className="login-subtitle">
        Please enter your details to sign in.
      </p>

      <form onSubmit={handleLogin}>
        <div className="login-field">
          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="login-role">Login as</label>
          <select
            id="login-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {error && <p className="login-error">{error}</p>}

        <button type="submit">Sign In</button>
      </form>

      <p className="login-footer">
        Tutas LMS · Your learning, your future.
      </p>
    </div>
  </div>
);
 
}

export default Login;