import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Loader from '../components/Loader';
import Meta from '../components/Meta';
import { useRegisterMutation } from '../slices/usersApiSlice';
import { setCredentials } from '../slices/authSlice';
import { toast } from 'react-toastify';
import { content } from '../content/site';

const RegisterScreen = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [register, { isLoading }] = useRegisterMutation();
  const { userInfo } = useSelector((state) => state.auth);

  const { search } = useLocation();
  const sp = new URLSearchParams(search);
  const redirect = sp.get('redirect') || '/';

  useEffect(() => {
    if (userInfo) {
      navigate(redirect);
    }
  }, [navigate, redirect, userInfo]);

  const submitHandler = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      const res = await register({ name, email, password }).unwrap();
      dispatch(setCredentials({ ...res }));
      navigate(redirect);
    } catch (err) {
      toast.error(err?.data?.message || err.error);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[#eae5d9] bg-white p-6 shadow-sm sm:p-8">
      <Meta title={`Register | ${content.brand.name}`} />
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
        {content.brand.name}
      </p>
      <h1 className="mt-1.5 font-serif text-3xl font-medium text-[#1e1b16]">Register</h1>
      <p className="mt-1 text-xs text-[#6b655b]">
        Create your Mall of Decor customer account for faster checkout &amp; order tracking.
      </p>

      <form onSubmit={submitHandler} className="mt-6 space-y-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-xs font-semibold text-[#1e1b16]">
            Name
          </label>
          <input
            id="name"
            type="text"
            required
            placeholder="Enter name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#e2dbcc] bg-[#f7f4ec]/50 px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-semibold text-[#1e1b16]">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            required
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#e2dbcc] bg-[#f7f4ec]/50 px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-xs font-semibold text-[#1e1b16]">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#e2dbcc] bg-[#f7f4ec]/50 px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="mb-1 block text-xs font-semibold text-[#1e1b16]">
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            required
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#e2dbcc] bg-[#f7f4ec]/50 px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          disabled={isLoading}
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8b3c15] disabled:opacity-50"
        >
          Register
        </button>

        {isLoading && <Loader />}
      </form>

      <div className="mt-6 border-t border-[#f1ecdf] pt-4 text-xs text-[#6b655b]">
        Already have an account?{' '}
        <Link
          to={redirect ? `/login?redirect=${redirect}` : '/login'}
          className="font-semibold text-[#a44a1d] hover:underline"
        >
          Login
        </Link>
      </div>
    </div>
  );
};

export default RegisterScreen;
