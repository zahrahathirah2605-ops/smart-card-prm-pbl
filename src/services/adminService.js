const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('smart_card_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleApiResponse = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Terjadi kesalahan pada server.');
    err.status = res.status;
    throw err;
  }
  return data;
};

export const getAdminStatisticsApi = async () => {
  const res = await fetch(`${API_URL}/admin/statistik`, {
    headers: getAuthHeaders(),
  });
  return handleApiResponse(res);
};

export const getAdminUsersApi = async (cari = '') => {
  const res = await fetch(
    `${API_URL}/admin/pengguna?cari=${encodeURIComponent(cari)}`,
    { headers: getAuthHeaders() }
  );
  const rows = await handleApiResponse(res);
  return Array.isArray(rows) ? rows : [];
};

export const createAdminUserApi = async (userData) => {
  const res = await fetch(`${API_URL}/admin/pengguna`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(userData),
  });
  return handleApiResponse(res);
};

export const updateAdminUserApi = async (id, userData) => {
  const res = await fetch(`${API_URL}/admin/pengguna/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(userData),
  });
  return handleApiResponse(res);
};

export const deleteAdminUserApi = async (id) => {
  const res = await fetch(`${API_URL}/admin/pengguna/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return handleApiResponse(res);
};

export const getAdminCardsApi = async (cari = '') => {
  const res = await fetch(`${API_URL}/admin/kartu?cari=${encodeURIComponent(cari)}`, {
    headers: getAuthHeaders(),
  });
  const data = await handleApiResponse(res);
  return Array.isArray(data) ? data : [];
};

export const updateAdminCardVisibilityApi = async (id, tampilPublik) => {
  const res = await fetch(`${API_URL}/admin/kartu/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ tampilPublik }),
  });
  return handleApiResponse(res);
};

export const getAdminActivitiesApi = async () => {
  const res = await fetch(`${API_URL}/admin/aktivitas`, {
    headers: getAuthHeaders(),
  });
  const data = await handleApiResponse(res);
  return Array.isArray(data) ? data : [];
};
