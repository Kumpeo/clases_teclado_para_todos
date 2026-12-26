/* Sincronización con Supabase (plan gratuito). Solo guarda apodos y avance; cada cuenta ve solo lo suyo (RLS). */
const CLOUD = (() => {
  const URL = 'https://bpgjnijnshthiiiimowc.supabase.co';
  const KEY = 'sb_publishable_eoheNPykWK04LURXGlhkGg_4ZxVy_pR'; // clave pública: segura en el navegador
  let sb = null, user = null, last = '';
  const subs = [];
  const ES = {
    'Invalid login credentials': 'Correo o contraseña incorrectos. Si es la primera vez, usa “Crear cuenta”.',
    'Email not confirmed': 'Falta confirmar el correo: abre el enlace que te llegó y vuelve a intentar.',
    'User already registered': 'Ese correo ya tiene cuenta. Usa “Iniciar sesión”.',
    'Password should be at least 6 characters.': 'La contraseña debe tener al menos 6 caracteres.'
  };
  const tr = e => { const m = (e && e.message) || String(e); if (ES[m]) return ES[m]; if (/rate limit/i.test(m)) return 'Demasiados intentos seguidos. Espera unos minutos.'; if (/fetch|network/i.test(m)) return 'Sin conexión a internet.'; return m; };
  async function init() {
    if (!(window.supabase && window.supabase.createClient)) return null;
    try {
      sb = window.supabase.createClient(URL, KEY, {auth: {persistSession: true, autoRefreshToken: true, storageKey: 'psr360-auth', detectSessionInUrl: true}});
      const {data} = await sb.auth.getSession();
      user = data.session ? data.session.user : null;
      sb.auth.onAuthStateChange((ev, s) => { user = s ? s.user : null; subs.forEach(f => f(ev, user)); });
    } catch (e) { sb = null; }
    return user;
  }
  const need = () => { if (!sb) throw new Error('La nube no está disponible en esta vista. Abre el curso desde su dirección web.'); };
  return {
    init, tr,
    available: () => !!sb,
    user: () => user,
    on: f => subs.push(f),
    async signUp(email, password) { need(); const {data, error} = await sb.auth.signUp({email, password, options: {emailRedirectTo: location.origin + location.pathname}}); if (error) throw error; return data; },
    async signIn(email, password) { need(); const {data, error} = await sb.auth.signInWithPassword({email, password}); if (error) throw error; return data; },
    async signOut() { if (sb) await sb.auth.signOut(); last = ''; },
    async pull() { if (!sb || !user) return null; const {data, error} = await sb.from('estado_familia').select('data').maybeSingle(); if (error) throw error; return data ? data.data : null; },
    async push(obj) {
      if (!sb || !user) return false;
      const body = JSON.stringify(obj); if (body === last) return true;
      const {error} = await sb.from('estado_familia').upsert({user_id: user.id, data: obj}, {onConflict: 'user_id'});
      if (error) throw error; last = body; return true;
    }
  };
})();
