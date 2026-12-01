import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ROLE_ROUTES = {
  admin: '/admin-dashboard',
  teacher: '/teacher-dashboard',
  student: '/student-dashboard',
};

function Login({ setCurrentUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await axios.post(
        'https://tutas.onrender.com/api/accounts/login/',
        {
          email: email,
          password: password
        }
      );



      const user = response.data;
      const targetRoute = ROLE_ROUTES[user?.role];

      if (!targetRoute) {
        setError('Your account role is missing or invalid. Please contact an administrator.');
        return;
      }

      const userObj = {
        id: user.user_id,
        email: user.email,
        role: user.role,
        token: user.token
      };

      localStorage.setItem('token', user.token);
      localStorage.setItem('currentUser', JSON.stringify(userObj));

      setCurrentUser(userObj);

      navigate(targetRoute);

      return;

    } catch (error) {
      if (error.response) {
        setError(
          error.response.data?.detail || 'Invalid email or password.'
        );
      } else {
        setError('Unable to connect to the server. Please try again.');
      }
    }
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
            <div className="login-password-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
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