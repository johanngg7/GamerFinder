"use client";

import { useState } from "react";
import { redirect } from "next/navigation";
import { doCreateUserWithEmailAndPassword } from "@/lib/FirebaseFunctions";
import { useAuth } from "@/lib/AuthContext";
import SocialSignIn from "@/components/SocialSignIn";
import { getAuthErrorMessage } from "@/lib/authErrors";
import Card from "@/components/Card";
import Button from "@/components/Button";
import FormField from "@/components/FormField";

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
    <Card title="Sign up">
      <form onSubmit={handleSignUp}>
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
          id="passwordOne"
          name="passwordOne"
          type="password"
          placeholder="Password"
          autoComplete="off"
          required
        />
        <FormField
          label="Confirm password"
          id="passwordTwo"
          name="passwordTwo"
          type="password"
          placeholder="Confirm password"
          autoComplete="off"
          required
        />

        <Button type="submit">Sign up</Button>
      </form>

      <div style={{ display: "flex", marginTop: "10px" }}>
        <SocialSignIn onError={setError} />
      </div>

      {error && <p className="field-error">{error}</p>}
    </Card>
  );
}

export default SignUp;
