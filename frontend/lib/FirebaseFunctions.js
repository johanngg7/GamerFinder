import {
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  signInWithEmailAndPassword,
  updatePassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { auth } from './firebase';

async function doCreateUserWithEmailAndPassword(email, password, displayName) {
  const {user} = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, {displayName: displayName});
}

async function doChangePassword(email, oldPassword, newPassword) {
  const user = auth.currentUser;
  if (!user) throw new Error('No user is currently signed in.');
  let credential = EmailAuthProvider.credential(email, oldPassword);
  await reauthenticateWithCredential(user, credential);

  await updatePassword(user, newPassword);
  await doSignOut();
}

async function doSignInWithEmailAndPassword(email, password) {
  await signInWithEmailAndPassword(auth, email, password);
}

async function doSocialSignIn() {
  let socialProvider = new GoogleAuthProvider();
  await signInWithPopup(auth, socialProvider);
}

async function doPasswordReset(email) {
  await sendPasswordResetEmail(auth, email);
}

async function doSignOut() {
  await signOut(auth);
}

export {
  doCreateUserWithEmailAndPassword,
  doSocialSignIn,
  doSignInWithEmailAndPassword,
  doPasswordReset,
  doSignOut,
  doChangePassword
};