/**
 * Pings the backend every 14 minutes to prevent Render free tier from sleeping.
 * Called once after the app loads successfully.
 */
const BACKEND = 'https://mpg-fuel-efficiency.onrender.com';
const INTERVAL = 14 * 60 * 1000; // 14 minutes

export function startKeepAlive() {
  const ping = () => fetch(`${BACKEND}/health`, { method: 'GET' }).catch(() => {});
  setInterval(ping, INTERVAL);
}
