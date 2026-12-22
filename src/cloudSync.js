// ============================================================================
// src/cloudSync.js
// Google Sign-In & Seamless Cloud-First Auto-Sync via Supabase (public.user_saves)
// Uses ONLY the public Project URL and Publishable Key with strict Postgres RLS.
// ============================================================================

import { buildFullSyncBundle, applyFullSyncBundle } from './state.js?v=310';

const SUPABASE_URL = 'https://lkmuxkdqhgkwkcbetifj.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_5sOjtiDMfDb1wI-oas-Jcg_r4j9LhI0';
const SUPABASE_ESM_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/+esm';

let supabaseClient = null;
let activeUser = null;
let saveTimer = null;
let isApplyingCloud = false;
let cloudStatus = 'idle'; // 'idle' | 'syncing' | 'synced' | 'error'
let lastCloudSyncIso = null;
let lastFocusCheckMs = 0;

function getLastSyncKey(uid) {
  return `po_cloud_synced_at_${uid}`;
}

function countBundleMons(bundle) {
  if (!bundle || !bundle.rosters) return 0;
  const m = Array.isArray(bundle.rosters.main) ? bundle.rosters.main.length : 0;
  const f = Array.isArray(bundle.rosters.f2p) ? bundle.rosters.f2p.length : 0;
  return m + f;
}

function formatShortTime(isoStr) {
  if (!isoStr) return 'Never';
  try {
    const d = new Date(isoStr);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch (e) {
    return isoStr;
  }
}

async function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;
  try {
    const mod = await import(SUPABASE_ESM_URL);
    if (mod && typeof mod.createClient === 'function') {
      supabaseClient = mod.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
  } catch (err) {
    console.warn('[CloudSync] Could not load Supabase SDK (continuing in Guest Mode):', err);
  }
  return supabaseClient;
}

function updateCloudHeaderUI() {
  const signInBtn = document.getElementById('cloud-signin-btn');
  const userWrap = document.getElementById('cloud-user-wrap');
  const avatarEl = document.getElementById('cloud-user-avatar');
  const statusEl = document.getElementById('cloud-sync-status-lbl');
  const popEmail = document.getElementById('cloud-pop-email');
  const popMeta = document.getElementById('cloud-pop-meta');

  if (!activeUser) {
    if (signInBtn) signInBtn.style.display = 'inline-flex';
    if (userWrap) userWrap.style.display = 'none';
    return;
  }

  if (signInBtn) signInBtn.style.display = 'none';
  if (userWrap) userWrap.style.display = 'inline-flex';

  const meta = activeUser.user_metadata || {};
  const pic = meta.avatar_url || meta.picture || '';
  if (avatarEl) {
    if (pic) {
      avatarEl.src = pic;
      avatarEl.style.display = 'block';
    } else {
      avatarEl.style.display = 'none';
    }
  }

  if (statusEl) {
    statusEl.className = `cloud-sync-status status-${cloudStatus}`;
    statusEl.textContent = cloudStatus === 'syncing'
      ? 'Saving...'
      : (cloudStatus === 'error' ? 'Sync Error' : 'Synced');
  }

  if (popEmail) {
    popEmail.textContent = activeUser.email || meta.full_name || 'Google Account';
  }
  if (popMeta) {
    popMeta.textContent = lastCloudSyncIso
      ? `Last synced: ${formatShortTime(lastCloudSyncIso)}`
      : 'Connected to Cloud Save';
  }
}

function refreshAppAfterCloudRestore() {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.reloadAllTabsAfterSync === 'function') {
      window.reloadAllTabsAfterSync();
      return;
    }
    window.location.reload();
  } catch (e) {
    window.location.reload();
  }
}

export async function pushNowToCloud(silent = true) {
  if (!activeUser || isApplyingCloud) return false;
  const sb = await getSupabaseClient();
  if (!sb) return false;

  cloudStatus = 'syncing';
  updateCloudHeaderUI();
  try {
    const bundle = buildFullSyncBundle();
    const nowIso = new Date().toISOString();
    const { error } = await sb
      .from('user_saves')
      .upsert(
        { user_id: activeUser.id, payload: bundle, updated_at: nowIso },
        { onConflict: 'user_id' }
      );
    if (error) throw error;
    lastCloudSyncIso = nowIso;
    localStorage.setItem(getLastSyncKey(activeUser.id), nowIso);
    cloudStatus = 'synced';
    updateCloudHeaderUI();
    if (!silent && typeof window.showAppToast === 'function') {
      window.showAppToast('Synced to Cloud', 'success');
    }
    return true;
  } catch (err) {
    console.error('[CloudSync] Push failed:', err);
    cloudStatus = 'error';
    updateCloudHeaderUI();
    return false;
  }
}

/**
 * Seamless Cloud-First Sync (zero conflict prompts):
 * - If Cloud has a save and this device is behind (or first sign-in): automatically loads Cloud Save.
 * - If Cloud is empty (brand-new Google account) and this device has Pokémon: automatically uploads Local Save.
 */
export async function syncWithCloud(forcePull = false, silent = true) {
  if (!activeUser || isApplyingCloud) return false;
  const sb = await getSupabaseClient();
  if (!sb) return false;

  cloudStatus = 'syncing';
  updateCloudHeaderUI();
  try {
    const { data, error } = await sb
      .from('user_saves')
      .select('payload, updated_at')
      .eq('user_id', activeUser.id)
      .maybeSingle();

    if (error) throw error;

    const localBundle = buildFullSyncBundle();
    const localCount = countBundleMons(localBundle);

    if (!data || !data.payload) {
      // Brand-new Cloud account -> seed from local device if any data exists
      if (localCount > 0) {
        await pushNowToCloud(true);
      } else {
        cloudStatus = 'synced';
        updateCloudHeaderUI();
      }
      return true;
    }

    lastCloudSyncIso = data.updated_at || null;
    const knownSyncIso = localStorage.getItem(getLastSyncKey(activeUser.id));
    const cloudTs = data.updated_at ? new Date(data.updated_at).getTime() : 0;
    const knownTs = knownSyncIso ? new Date(knownSyncIso).getTime() : 0;
    const cloudIsNewer = !knownSyncIso || (cloudTs > knownTs + 1500);

    if (forcePull || cloudIsNewer) {
      isApplyingCloud = true;
      await applyFullSyncBundle(data.payload, false);
      localStorage.setItem(getLastSyncKey(activeUser.id), data.updated_at || new Date().toISOString());
      isApplyingCloud = false;
      cloudStatus = 'synced';
      updateCloudHeaderUI();
      if (!silent && typeof window.showAppToast === 'function') {
        window.showAppToast('Synced latest data from Cloud', 'success');
      }
      refreshAppAfterCloudRestore();
      return true;
    }

    cloudStatus = 'synced';
    updateCloudHeaderUI();
    if (!silent && typeof window.showAppToast === 'function') {
      window.showAppToast('Already up to date with Cloud', 'success');
    }
    return true;
  } catch (err) {
    console.error('[CloudSync] Sync failed:', err);
    cloudStatus = 'error';
    updateCloudHeaderUI();
    return false;
  }
}

export function scheduleCloudSave() {
  if (!activeUser || isApplyingCloud) return;
  if (saveTimer) clearTimeout(saveTimer);
  cloudStatus = 'syncing';
  updateCloudHeaderUI();
  saveTimer = setTimeout(() => {
    saveTimer = null;
    pushNowToCloud(true);
  }, 1200);
}

export async function signInWithGoogle() {
  const sb = await getSupabaseClient();
  if (!sb) {
    if (typeof window.showAppToast === 'function') {
      window.showAppToast('Cloud Sign-In is unavailable offline.', 'error');
    }
    return;
  }
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo }
  });
  if (error) {
    console.error('[CloudSync] Google Sign-In error:', error);
    if (typeof window.showAppToast === 'function') {
      window.showAppToast(`Sign-In error: ${error.message}`, 'error');
    }
  }
}

export async function signOutCloud() {
  const sb = await getSupabaseClient();
  if (sb) {
    try { await sb.auth.signOut(); } catch (e) {}
  }
  activeUser = null;
  cloudStatus = 'idle';
  lastCloudSyncIso = null;
  const pop = document.getElementById('cloud-account-popover');
  if (pop) pop.style.display = 'none';
  updateCloudHeaderUI();
  if (typeof window.showAppToast === 'function') {
    window.showAppToast('Signed out (Guest Mode active)', 'info');
  }
}

export async function initCloudAuth() {
  const signInBtn = document.getElementById('cloud-signin-btn');
  if (signInBtn) signInBtn.addEventListener('click', () => signInWithGoogle());

  const userTrigger = document.getElementById('cloud-user-btn');
  const popover = document.getElementById('cloud-account-popover');
  if (userTrigger && popover) {
    userTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = popover.style.display !== 'none';
      popover.style.display = open ? 'none' : 'flex';
    });
    document.addEventListener('click', (e) => {
      if (popover.style.display !== 'none' && !popover.contains(e.target) && !userTrigger.contains(e.target)) {
        popover.style.display = 'none';
      }
    });
  }

  const syncBtn = document.getElementById('cloud-pop-sync-btn');
  if (syncBtn) syncBtn.addEventListener('click', () => {
    if (popover) popover.style.display = 'none';
    syncWithCloud(true, false);
  });

  const backupBtn = document.getElementById('cloud-pop-backup-btn');
  if (backupBtn) backupBtn.addEventListener('click', () => {
    if (popover) popover.style.display = 'none';
    if (typeof window.openSyncModal === 'function') window.openSyncModal();
  });

  const signOutBtn = document.getElementById('cloud-pop-signout-btn');
  if (signOutBtn) signOutBtn.addEventListener('click', () => signOutCloud());

  // Automatically check for updates from other devices when returning to this tab
  const handleFocusSync = () => {
    if (!activeUser || isApplyingCloud || saveTimer) return;
    if (document.visibilityState && document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastFocusCheckMs < 10000) return;
    lastFocusCheckMs = now;
    syncWithCloud(false, true);
  };
  document.addEventListener('visibilitychange', handleFocusSync);
  window.addEventListener('focus', handleFocusSync);

  if (typeof window !== 'undefined') {
    window.scheduleCloudSave = scheduleCloudSave;
    window.signInWithGoogle = signInWithGoogle;
    window.signOutCloud = signOutCloud;
  }

  const sb = await getSupabaseClient();
  if (!sb) return;

  const { data: { session } } = await sb.auth.getSession();
  if (session && session.user) {
    activeUser = session.user;
    updateCloudHeaderUI();
    await syncWithCloud(false, true);
  } else {
    updateCloudHeaderUI();
  }

  sb.auth.onAuthStateChange(async (event, nextSession) => {
    const prevId = activeUser?.id || null;
    activeUser = nextSession?.user || null;
    updateCloudHeaderUI();
    if (event === 'SIGNED_IN' && activeUser && activeUser.id !== prevId) {
      await syncWithCloud(false, true);
    }
  });
}
