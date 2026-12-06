/**
 * Firebase Configuration
 * -----------------------------------------------------------
 * Replace the placeholder values below with your own Firebase
 * project configuration from:
 * Firebase Console -> Project Settings -> General -> Your apps
 *
 * Until you add your real config, the portal runs automatically
 * in Local Preview Mode (using browser localStorage) so you can
 * test every feature right away.
 */
export const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

export function isFirebaseConfigured() {
  return (
    Boolean(firebaseConfig.apiKey) &&
    firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
    Boolean(firebaseConfig.projectId) &&
    firebaseConfig.projectId !== 'YOUR_PROJECT_ID'
  );
}
