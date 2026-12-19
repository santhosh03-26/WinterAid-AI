const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  listShelters: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'all') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/shelters${suffix}`);
  },
  addShelterNeed: (shelterId, payload) =>
    request(`/shelters/${encodeURIComponent(shelterId)}/needs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getShelterSummary: (shelterId) =>
    request('/ai/shelter-summary', {
      method: 'POST',
      body: JSON.stringify({ shelterId }),
    }),
  parseItemDescription: (description) =>
    request('/ai/parse-item', {
      method: 'POST',
      body: JSON.stringify({ description }),
    }),
  matchDonation: (payload) =>
    request('/match', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listDonations: (status) =>
    request(status && status !== 'all' ? `/donations?status=${encodeURIComponent(status)}` : '/donations'),
  createDonation: (payload) =>
    request('/donations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateDonationStatus: (donationId, payload) =>
    request(`/donations/${encodeURIComponent(donationId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
