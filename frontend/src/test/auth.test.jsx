import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { renderWithRouter } from './utils';
import Login from '../pages/Login';
import Register from '../pages/Register';
import { ProtectedRoute } from '../routes/guards';

const auth = vi.hoisted(() => ({ value: { user: null, loading: false, login: vi.fn(), register: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }));

beforeEach(() => { auth.value = { user: null, loading: false, login: vi.fn(), register: vi.fn() }; });

describe('Login', () => {
  it('shows validation errors and does not call the API for empty input', async () => {
    renderWithRouter(<Login />);
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(auth.value.login).not.toHaveBeenCalled();
  });

  it('submits valid credentials', async () => {
    auth.value.login.mockResolvedValue({ role: 'student' });
    renderWithRouter(<Login />);
    await userEvent.type(screen.getByLabelText(/college email/i), 'aarav@campus.edu');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Student@123');
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    await waitFor(() => expect(auth.value.login).toHaveBeenCalledWith({ email: 'aarav@campus.edu', password: 'Student@123' }));
  });

  it('shows the server error for wrong credentials', async () => {
    auth.value.login.mockRejectedValue({ response: { status: 401, data: { message: 'Invalid email or password' } } });
    renderWithRouter(<Login />);
    await userEvent.type(screen.getByLabelText(/college email/i), 'a@campus.edu');
    await userEvent.type(screen.getByLabelText(/^password/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});

describe('Register', () => {
  it('validates password strength and confirmation', async () => {
    renderWithRouter(<Register />);
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText(/college email/i), 'asha@campus.edu');
    await userEvent.type(screen.getByLabelText('Password'), 'weak');
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'different');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(auth.value.register).not.toHaveBeenCalled();
  });

  it('registers with valid data', async () => {
    auth.value.register.mockResolvedValue({});
    renderWithRouter(<Register />);
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText(/college email/i), 'asha@campus.edu');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rdOK');
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'Passw0rdOK');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(auth.value.register).toHaveBeenCalledTimes(1));
  });
});

describe('route protection', () => {
  const tree = (
    <Routes>
      <Route element={<ProtectedRoute />}><Route path="/secret" element={<p>Secret page</p>} /></Route>
      <Route path="/login" element={<p>Login page</p>} />
    </Routes>
  );
  it('redirects anonymous visitors to login', () => {
    renderWithRouter(tree, { route: '/secret' });
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
  it('lets logged-in users through', () => {
    auth.value.user = { name: 'A', role: 'student' };
    renderWithRouter(tree, { route: '/secret' });
    expect(screen.getByText('Secret page')).toBeInTheDocument();
  });
});
