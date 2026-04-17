const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';

function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  try {
    const saved = localStorage.getItem('nyamnyam_user');
    if (saved) {
      const { userName } = JSON.parse(saved);
      if (userName) headers['X-User-Name'] = encodeURIComponent(userName);
    }
  } catch {
    // ignore
  }
  return headers;
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: getHeaders(),
    ...options,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.error || 'Unknown error');
  }
  // API returns { success, data } — unwrap to just return data
  return json?.data !== undefined ? json.data : json;
}

// Rounds
export const fetchCurrentRound = () => request('/rounds/current');
export const createRound = (data) =>
  request('/rounds', { method: 'POST', body: JSON.stringify(data) });
export const updateRoundStatus = (id, status) =>
  request(`/rounds/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

// Items
export const fetchItems = (roundId) => request(`/items/${roundId}`);
export const addItem = (roundId, item) =>
  request(`/items/${roundId}`, {
    method: 'POST',
    body: JSON.stringify(item),
  });
export const updateItem = (id, data) =>
  request(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteItem = (id) =>
  request(`/items/${id}`, { method: 'DELETE' });
export const promoteItem = (id) =>
  request(`/items/${id}/promote`, { method: 'PATCH' });

// Categories
export const fetchCategories = () => request('/categories');
export const addCategory = (data) =>
  request('/categories', { method: 'POST', body: JSON.stringify(data) });
export const updateCategory = (id, data) =>
  request(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteCategory = (id) =>
  request(`/categories/${id}`, { method: 'DELETE' });

// Defaults
export const fetchDefaults = () => request('/defaults');
export const addDefault = (data) =>
  request('/defaults', { method: 'POST', body: JSON.stringify(data) });
export const updateDefault = (id, data) =>
  request(`/defaults/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteDefault = (id) =>
  request(`/defaults/${id}`, { method: 'DELETE' });

// Settings
export const fetchSettings = () => request('/settings');
export const updateSettings = (data) =>
  request('/settings', { method: 'PATCH', body: JSON.stringify(data) });

// Search (네이버 쇼핑)
export const searchProducts = (keyword) =>
  request('/scrape', { method: 'POST', body: JSON.stringify({ keyword }) });

// Members
export const fetchMembers = () => request('/members');
export const addMember = (name) =>
  request('/members', { method: 'POST', body: JSON.stringify({ name }) });
export const updateMember = (id, name) =>
  request(`/members/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
export const deleteMember = (id) =>
  request(`/members/${id}`, { method: 'DELETE' });

// Participations
export const fetchParticipations = (roundId) =>
  request(`/participations/${roundId}`);
export const createParticipation = (roundId, data) =>
  request(`/participations/${roundId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
