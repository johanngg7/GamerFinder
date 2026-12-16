"use client";

import React, { useState, useEffect, useContext, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { authFetch } from "./authFetch";

export const AuthContext = React.createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [profileComplete, setProfileComplete] = useState(null);
  const [username, setUsername] = useState(null);
  const [role, setRole] = useState(null);

  const refreshProfile = useCallback(async (user) => {
    user = user ?? auth.currentUser;
    if (!user) {
      setProfileComplete(null);
      setUsername(null);
      setRole(null);
      return;
    }
    try {
      const res = await authFetch("/api/me");
      if (!res.ok) {
        throw new Error("Failed to load profile");
      }
      const data = await res.json();
      setProfileComplete(data.profileComplete);
      setUsername(data.username);
      setRole(data.role);
    } catch {
      setProfileComplete(null);
      setUsername(null);
      setRole(null);
    }
  }, []);

  useEffect(() => {
    let myListener = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      await refreshProfile(user);
      setLoadingUser(false);
    });
    return () => {
      if (myListener) myListener();
    };
  }, [refreshProfile]);

  if (loadingUser) {
    return (
      <div>
        <h1>Loading...</h1>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ currentUser, profileComplete, refreshProfile, username, role }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
