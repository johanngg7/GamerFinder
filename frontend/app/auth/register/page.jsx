"use client";

import { useState } from "react";
import { redirect } from "next/navigation";
import { doCreateUserWithEmailAndPassword } from "@/lib/FirebaseFunctions";
import { useAuth } from "@/lib/AuthContext";
import SocialSignIn from "@/components/SocialSignIn";
import { getAuthErrorMessage } from "@/lib/authErrors";

function SignUp() {
  const { currentUser } = useAuth();
  const [error, setError] = useState("");
  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");
    const { email, passwordOne, passwordTwo } = e.target.elements;

    const emailValue = email.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(emailValue)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (passwordOne.value.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (passwordOne.value !== passwordTwo.value) {
      setError("Passwords do not match");
      return;
    }

    try {
      await doCreateUserWithEmailAndPassword(emailValue, passwordOne.value);
    } catch (err) {
      console.log(err);
      setError(getAuthErrorMessage(err));
    }
  };

  if (currentUser) {
    redirect("/");
  }

  return (
    <div className="card">
      <h1>Sign up</h1>
      <form onSubmit={handleSignUp}>
        <div className="form-group">
          <label>
            Email:
            <br />
            <input
              className="form-control"
              required
              name="email"
              type="email"
              placeholder="Email"
            />
          </label>
        </div>
        <div className="form-group">
          <label>
            Password:
            <br />
            <input
              className="form-control"
              id="passwordOne"
              name="passwordOne"
              type="password"
              placeholder="Password"
              autoComplete="off"
              required
            />
          </label>
        </div>
        <div className="form-group">
          <label>
            Confirm Password:
            <br />
            <input
              className="form-control"
              name="passwordTwo"
              type="password"
              placeholder="Confirm Password"
              autoComplete="off"
              required
            />
          </label>
        </div>
        <button
          className="button"
          id="submitButton"
          name="submitButton"
          type="submit"
        >
          Sign Up
        </button>
      </form>
      <br />
      <SocialSignIn onError={setError} />
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default SignUp;
