"use client";

import { useState } from 'react';
import SocialSignIn from '@/components/SocialSignIn';
import { useAuth } from '@/lib/AuthContext';
import { redirect } from 'next/navigation';
import { getAuthErrorMessage } from '@/lib/authErrors';
import {
  doSignInWithEmailAndPassword,
  doPasswordReset
} from '@/lib/FirebaseFunctions';

function SignIn() {
  const {currentUser} = useAuth();
  const [error, setError] = useState('');
  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    let {email, password} = event.target.elements;

    try {
      await doSignInWithEmailAndPassword(email.value, password.value);
    } catch (err) {
			console.log(err.message);
      setError(getAuthErrorMessage(err));
    }
  };

  const passwordReset = (event) => {
    event.preventDefault();
    setError('');
    let email = document.getElementById('email').value;
    if (!email) {
      setError('Please enter an email address.');
      return;
    }
    try {
      doPasswordReset(email);
      setError('Password reset email sent.');
    } catch (err) {
			console.log(err.message);
      getAuthErrorMessage(err);
    }
  };
  if (currentUser) {
    redirect('/');
  }
  return (
    <div>
      <div className='card'>
        <h1>Log-In</h1>
        <form className='form' onSubmit={handleLogin}>
          <div className='form-group'>
            <label>
              Email Address:
              <br />
              <input
                name='email'
                id='email'
                type='email'
                placeholder='Email'
                required
                autoFocus={true}
              />
            </label>
          </div>
          <br />
          <div className='form-group'>
            <label>
              Password:
              <br />
              <input
                name='password'
                type='password'
                placeholder='Password'
                autoComplete='off'
                required
              />
            </label>
          </div>

          <button className='button' type='submit'>
            Log in
          </button>

          <button className='forgotPassword' onClick={passwordReset}>
            Forgot Password
          </button>
        </form>

        <br />
        <SocialSignIn onError={setError}/>
      </div>
      {error && <p className='error'>{error}</p>}
    </div>
  );
}

export default SignIn;