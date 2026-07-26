const apiUrl = process.env.SMOKE_API_URL ?? 'http://localhost:4000/api';

async function request(path, options = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const adminLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({
    email: process.env.SMOKE_ADMIN_EMAIL ?? 'admin@example.com',
    password: process.env.SMOKE_ADMIN_PASSWORD ?? 'admin123456',
  }),
});
assert(adminLogin.status === 201 && adminLogin.body.accessToken, 'Admin login failed');

const me = await request('/auth/me', { token: adminLogin.body.accessToken });
assert(me.status === 200 && me.body.role === 'ADMIN', 'GET /auth/me failed');

const shops = await request('/target-shops?page=1&pageSize=10', {
  token: adminLogin.body.accessToken,
});
assert(shops.status === 200 && Array.isArray(shops.body.items), 'Target shop list failed');

const refresh = await request('/auth/refresh', {
  method: 'POST',
  body: JSON.stringify({ refreshToken: adminLogin.body.refreshToken }),
});
assert(refresh.status === 201 && refresh.body.accessToken, 'Refresh token rotation failed');

const operatorLogin = await request('/auth/login', {
  method: 'POST',
  body: JSON.stringify({
    email: process.env.SMOKE_OPERATOR_EMAIL ?? 'operator@example.com',
    password: process.env.SMOKE_OPERATOR_PASSWORD ?? 'operator123456',
  }),
});
assert(operatorLogin.status === 201, 'Operator login failed');

const forbiddenUsers = await request('/users?page=1&pageSize=10', {
  token: operatorLogin.body.accessToken,
});
assert(forbiddenUsers.status === 403, 'Operator unexpectedly accessed user management');

console.log('Smoke test passed: auth, refresh, shop access, and role enforcement.');
