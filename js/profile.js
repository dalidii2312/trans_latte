const Profile = (() => {
  async function validToken() {
    const s = await Auth.validSession();
    return s?.access_token ? s : null;
  }

  async function getMyRole() {
    const s = await validToken();
    if (!s) return null;
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${s.user.id}&select=role`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.access_token}` }
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.[0]?.role || 'reader';
    } catch {
      return null;
    }
  }

  async function isAdmin() {
    const s = await validToken();
    if (!s) return false;
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      if (!res.ok) return false;
      return await res.json() === true;
    } catch {
      return false;
    }
  }

  async function listUsers() {
    const s = await validToken();
    if (!s) throw new Error('Не авторизован');
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/list_users`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || data.details || 'Не удалось получить список пользователей');
    return data;
  }

  async function updateRole(userId, newRole) {
    const s = await validToken();
    if (!s) throw new Error('Не авторизован');
    const res = await fetch(`${SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${userId}`, {
      method: 'PATCH',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ role: newRole })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || data.details || 'Не удалось изменить роль');
    }
  }

  return { getMyRole, isAdmin, listUsers, updateRole };
})();
