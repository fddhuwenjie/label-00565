(function () {
  const TOKEN_KEY = 'bom_token';
  const USER_KEY = 'bom_user';
  const API = (typeof window !== 'undefined' && window.API_BASE) || '/api';

  window.auth = {
    getToken: () => localStorage.getItem(TOKEN_KEY),
    getUser: () => { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; } },
    hasPermission: (perm) => {
      const user = window.auth.getUser();
      if (!user) return false;
      if (user.role === 'admin') return true;
      const perms = (user.permissions || '').split(',');
      return perms.includes(perm);
    },
    setAuth: (token, user) => {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    clear: () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); },
    isLoggedIn: () => !!localStorage.getItem(TOKEN_KEY),

    login: async (username, password) => {
      const r = await fetch(API + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        const msg = err.detail || err.message || err.title || (typeof err === 'string' ? err : '登录失败');
        throw new Error(msg);
      }
      const data = await r.json();
      window.auth.setAuth(data.token, { username: data.username, displayName: data.displayName, role: data.role, permissions: data.permissions });
      return data;
    },

    apiFetch: (url, opts = {}) => {
      const token = window.auth.getToken();
      const h = { ...opts.headers };
      if (token) h['Authorization'] = 'Bearer ' + token;
      return fetch((url.startsWith('http') ? '' : API) + url, { ...opts, headers: h });
    }
  };
})();
