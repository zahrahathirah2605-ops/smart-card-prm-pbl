const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const loginApi = async (email, password) => {
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Email atau kata sandi salah');
  }
  return data;
};
