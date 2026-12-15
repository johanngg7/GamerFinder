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
import Card from "@/components/Card";
import Button from "@/components/Button";
import FormField from "@/components/FormField";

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
    <Card title="Log in">
      <form onSubmit={handleLogin}>
        <FormField
          label="Email"
          id="email"
          name="email"
          type="email"
          placeholder="Email"
          required
          autoFocus
        />
        <FormField
          label="Password"
          id="password"
          name="password"
          type="password"
          placeholder="Password"
          required
        />

        <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
          <Button type="submit">Log in</Button>
          <Button type="button" variant="secondary" onClick={passwordReset}>
            Forgot password
          </Button>
        </div>
      </form>

      <div>
        <SocialSignIn onError={setError} />
      </div>

      {error && <p className="field-error">{error}</p>}
    </Card>
  );
}

export default SignIn;