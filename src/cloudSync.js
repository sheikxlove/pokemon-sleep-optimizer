// ============================================================================
// src/cloudSync.js
// Google Sign-In & Automatic Cloud Save via Supabase (public.user_saves)
// Uses ONLY the public Project URL and Publishable Key with strict Postgres RLS.
// ============================================================================

import { buildFullSyncBundle, applyFullSyncBundle } from './state.js?v=309';

const SUPABASE_URL = 'https://lkmuxkdqhgkwkcbetifj.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_5sOjtiDMfDb1wI-oas-Jcg_r4j9LhI0';
const SUPABASE_ESM_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/+esm';

let supabaseClient = null;
let activeUser = null;
let saveTimer = null;
let isApplyingCloud = false;
let cloudStatus = 'idle'; // 'idle' | 'syncing' | 'synced' | 'error'
let lastCloudSyncIso = null;
let pendingConflict = null;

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
      ? `Last cloud save: ${formatShortTime(lastCloudSyncIso)}`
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

function showConflictModal(localBundle, cloudRow) {
  pendingConflict = { localBundle, cloudRow };
  const modal = document.getElementById('cloud-sync-conflict-modal');
  const localMeta = document.getElementById('cloud-conflict-local-meta');
  const cloudMeta = document.getElementById('cloud-conflict-cloud-meta');
  if (localMeta) {
    localMeta.textContent = `${countBundleMons(localBundle)} Pokémon on this device`;
  }
  if (cloudMeta) {
    cloudMeta.textContent = `${countBundleMons(cloudRow.payload)} Pokémon · Saved ${formatShortTime(cloudRow.updated_at)}`;
  }
  if (modal) modal.style.display = 'flex';
}

function closeConflictModal() {
  const modal = document.getElementById('cloud-sync-conflict-modal');
  if (modal) modal.style.display = 'none';
  pendingConflict = null;
}

export async function pushNowToCloud(silent = false) {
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
      window.showAppToast('Saved to Cloud!', 'success');
    }
    return true;
  } catch (err) {
    console.error('[CloudSync] Push failed:', err);
    cloudStatus = 'error';
    updateCloudHeaderUI();
    if (!silent && typeof window.showAppToast === 'function') {
      window.showAppToast('Cloud save failed. Please try again.', 'error');
    }
    return false;
  }
}

export async function pullNowFromCloud(forceApply = false) {
  if (!activeUser) return false;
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
      // Cloud is empty -> upload local data if any exists
      if (localCount > 0) {
        await pushNowToCloud(true);
      } else {
        cloudStatus = 'synced';
        updateCloudHeaderUI();
      }
      return true;
    }

    const cloudCount = countBundleMons(data.payload);
    lastCloudSyncIso = data.updated_at || null;
    const knownSyncIso = localStorage.getItem(getLastSyncKey(activeUser.id));

    if (forceApply || localCount === 0) {
      isApplyingCloud = true;
      await applyFullSyncBundle(data.payload, { pushToServer: false });
      localStorage.setItem(getLastSyncKey(activeUser.id), data.updated_at || new Date().toISOString());
      isApplyingCloud = false;
      cloudStatus = 'synced';
      updateCloudHeaderUI();
      if (typeof window.showAppToast === 'function') {
        window.showAppToast(`Loaded ${cloudCount} Pokémon from Cloud Save`, 'success');
      }
      refreshAppAfterCloudRestore();
      return true;
    }

    if (knownSyncIso && data.updated_at) {
      const cloudTs = new Date(data.updated_at).getTime();
      const knownTs = new Date(knownSyncIso).getTime();
      if (cloudTs > knownTs + 2000) {
        // Cloud has newer save from another device -> pull automatically
        isApplyingCloud = true;
        await applyFullSyncBundle(data.payload, { pushToServer: false });
        localStorage.setItem(getLastSyncKey(activeUser.id), data.updated_at);
        isApplyingCloud = false;
        cloudStatus = 'synced';
        updateCloudHeaderUI();
        if (typeof window.showAppToast === 'function') {
          window.showAppToast('Synced latest changes from Cloud', 'success');
        }
        refreshAppAfterCloudRestore();
        return true;
      }
      // Already in sync with this device
      cloudStatus = 'synced';
      updateCloudHeaderUI();
      return true;
    }

    // First sign-in on this device where BOTH local and cloud have Pokémon -> ask safely!
    if (localCount > 0 && cloudCount > 0) {
      cloudStatus = 'synced';
      updateCloudHeaderUI();
      showConflictModal(localBundle, data);
      return true;
    }

    cloudStatus = 'synced';
    updateCloudHeaderUI();
    return true;
  } catch (err) {
    console.error('[CloudSync] Pull failed:', err);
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
  }, 1500);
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
    window.showAppToast('Signed out (local data kept in Guest Mode)', 'info');
  }
}

export async function initCloudAuth() {
  // Bind UI buttons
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

  const pullBtn = document.getElementById('cloud-pop-pull-btn');
  if (pullBtn) pullBtn.addEventListener('click', () => {
    if (popover) popover.style.display = 'none';
    pullNowFromCloud(true);
  });

  const pushBtn = document.getElementById('cloud-pop-push-btn');
  if (pushBtn) pushBtn.addEventListener('click', () => {
    if (popover) popover.style.display = 'none';
    pushNowToCloud(false);
  });

  const signOutBtn = document.getElementById('cloud-pop-signout-btn');
  if (signOutBtn) signOutBtn.addEventListener('click', () => signOutCloud());

  // Bind Conflict Modal buttons
  const useCloudBtn = document.getElementById('cloud-conflict-use-cloud');
  if (useCloudBtn) {
    useCloudBtn.addEventListener('click', async () => {
      const row = pendingConflict?.cloudRow;
      closeConflictModal();
      if (row && row.payload) {
        isApplyingCloud = true;
        await applyFullSyncBundle(row.payload, { pushToServer: false });
        localStorage.setItem(getLastSyncKey(activeUser.id), row.updated_at || new Date().toISOString());
        isApplyingCloud = false;
        refreshAppAfterCloudRestore();
      }
    });
  }
  const useLocalBtn = document.getElementById('cloud-conflict-use-local');
  if (useLocalBtn) {
    useLocalBtn.addEventListener('click', async () => {
      closeConflictModal();
      await pushNowToCloud(false);
    });
  }
  const closeConfBtn = document.getElementById('cloud-conflict-close');
  if (closeConfBtn) closeConfBtn.addEventListener('click', closeConflictModal);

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
    await pullNowFromCloud(false);
  } else {
    updateCloudHeaderUI();
  }

  sb.auth.onAuthStateChange(async (event, nextSession) => {
    const prevId = activeUser?.id || null;
    activeUser = nextSession?.user || null;
    updateCloudHeaderUI();
    if (event === 'SIGNED_IN' && activeUser && activeUser.id !== prevId) {
      await pullNowFromCloud(false);
    }
  });
}
