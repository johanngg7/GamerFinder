"use client";
import Image from 'next/image';
import {doSocialSignIn} from '@/lib/FirebaseFunctions';
import { getAuthErrorMessage } from '@/lib/authErrors';

const SocialSignIn = ({ onError }) => {
  const socialSignOn = async () => {
		onError('');
    try {
      await doSocialSignIn();
    } catch (error) {
			console.log(error);
      onError(getAuthErrorMessage(error));
    }
  };
  return (
    <button 
      type="button" 
      onClick={socialSignOn}   
      style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '10px',
      padding: '8px 16px',
    }}>
      <Image
        src="/imgs/google_logo.png"
        alt=""
        width={20}
        height={20}
      />
      Sign In With Google
    </button>
  );
};

export default SocialSignIn;