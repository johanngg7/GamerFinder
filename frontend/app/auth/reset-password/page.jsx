"use client";

import React, { useContext, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { doChangePassword } from "@/lib/FirebaseFunctions";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { useRouter } from "next/navigation";

function ChangePassword() {
  const { currentUser } = useAuth();
  const [error, setError] = useState("");
  const router = useRouter();
  console.log(currentUser);

  const submitForm = async (event) => {
    event.preventDefault();
    setError("");
    const { currentPassword, newPasswordOne, newPasswordTwo } =
      event.target.elements;

    if (newPasswordOne.value.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (newPasswordOne.value !== newPasswordTwo.value) {
      setError("New Passwords do not match, please try again");
      return;
    }

    try {
      await doChangePassword(
        currentUser.email,
        currentPassword.value,
        newPasswordOne.value,
      );
      alert("Password has been changed, you will now be logged out");
      router.replace("/");
    } catch (err) {
      setError(getAuthErrorMessage(error));
    }
  };

  if (!currentUser) {
    return null;
  }

  if (currentUser.providerData[0].providerId === "password") {
    return (
      <div>
        <h2>Change Your Password Below</h2>
        <form onSubmit={submitForm}>
          <div className="form-group">
            <label>
              Current Password:
              <input
                className="form-control"
                name="currentPassword"
                id="currentPassword"
                type="password"
                placeholder="Current Password"
                autoComplete="off"
                required
              />
            </label>
          </div>

          <div className="form-group">
            <label>
              New Password:
              <input
                className="form-control"
                name="newPasswordOne"
                id="newPasswordOne"
                type="password"
                placeholder="Password"
                autoComplete="off"
                required
              />
            </label>
          </div>
          <div className="form-group">
            <label>
              Confirm New Password:
              <input
                className="form-control"
                name="newPasswordTwo"
                id="newPasswordTwo"
                type="password"
                placeholder="Confirm Password"
                autoComplete="off"
                required
              />
            </label>
          </div>

          <button className="button" type="submit">
            Change Password
          </button>
        </form>
        <br />
        {error && <p className="error">{error}</p>}
      </div>
    );
  } else {
    return (
      <div>
        <h2>
          You are signed in using a Social Media Provider, You cannot change
          your password
        </h2>
      </div>
    );
  }
}

export default ChangePassword;
