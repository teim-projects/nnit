import { useState, useEffect } from 'react';
import { getStoredToken, logoutUser, refreshAccessToken, resolveUserDisplayName, healDesignRequests } from '../utils/auth';

const AUTH_CACHE_TTL_MS = 60_000;
let cachedAuth = { token: "", baseApi: "", data: null, fetchedAt: 0 };
let inFlightAuthPromise = null;
let inFlightKey = "";

export function clearAuthCache() {
  cachedAuth = { token: "", baseApi: "", data: null, fetchedAt: 0 };
  inFlightAuthPromise = null;
  inFlightKey = "";
}

if (typeof window !== "undefined") {
  window.addEventListener("authChange", clearAuthCache);
  window.addEventListener("storage", (e) => {
    if (!e.key || e.key === "access" || e.key === "access_token" || e.key === "token" || e.key === "authToken") {
      clearAuthCache();
    }
  });
}

function getFreshCachedAuth(token, cleanBase) {
  if (
    cachedAuth.data &&
    cachedAuth.token === token &&
    cachedAuth.baseApi === cleanBase &&
    Date.now() - cachedAuth.fetchedAt < AUTH_CACHE_TTL_MS
  ) {
    return cachedAuth.data;
  }
  return null;
}

export async function fetchCurrentUser(baseApi, { forceRefresh = false } = {}) {
  const token = getStoredToken();
  const cleanBase = (baseApi || import.meta.env.VITE_BASE_API_URL || "").replace(/\/$/, "");
  if (!token || !cleanBase) {
    clearAuthCache();
    return null;
  }

  if (!forceRefresh) {
    const fresh = getFreshCachedAuth(token, cleanBase);
    if (fresh) return fresh;
  }

  const key = `${cleanBase}::${token}`;
  if (!forceRefresh && inFlightAuthPromise && inFlightKey === key) {
    return inFlightAuthPromise;
  }

  inFlightKey = key;
  inFlightAuthPromise = (async () => {
    let res = await fetch(`${cleanBase}/auth/me/`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.status === 401) {
      const refreshed = await refreshAccessToken(cleanBase);
      if (refreshed) {
        res = await fetch(`${cleanBase}/auth/me/`, {
          headers: { Authorization: `Bearer ${refreshed}` }
        });
      }
    }

    if (!res.ok) {
      if (res.status === 401 && getStoredToken() === token) {
        clearAuthCache();
        logoutUser(true);
      }
      throw new Error(`Auth check failed (${res.status})`);
    }

    const data = await res.json();
    cachedAuth = {
      token: getStoredToken() || token,
      baseApi: cleanBase,
      data,
      fetchedAt: Date.now()
    };
    return data;
  })().finally(() => {
    if (inFlightKey === key) {
      inFlightAuthPromise = null;
      inFlightKey = "";
    }
  });

  return inFlightAuthPromise;
}

export function useUserRole(baseApi) {
  const initialToken = getStoredToken();
  const initialBase = (baseApi || import.meta.env.VITE_BASE_API_URL || "").replace(/\/$/, "");
  const initialCached = initialToken && initialBase ? getFreshCachedAuth(initialToken, initialBase) : null;

  const [userRole, setUserRole] = useState(() => initialCached?.role ?? null);
  const [userData, setUserData] = useState(() => initialCached ?? null);
  const [userName, setUserName] = useState(() =>
    initialCached ? (resolveUserDisplayName(initialCached) || localStorage.getItem("user_name") || "") : (localStorage.getItem("user_name") || "")
  );
  const [isSuperUser, setIsSuperUser] = useState(() =>
    initialCached ? (!!initialCached.is_superuser || initialCached.role?.name?.toLowerCase() === 'admin') : false
  );
  const [isLoading, setIsLoading] = useState(() => !initialCached);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    const handleAuthChange = () => {
      clearAuthCache();
      setTrigger(prev => prev + 1);
    };
    window.addEventListener("authChange", handleAuthChange);
    return () => {
      window.removeEventListener("authChange", handleAuthChange);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const token = getStoredToken();
    const cleanBase = (baseApi || import.meta.env.VITE_BASE_API_URL || "").replace(/\/$/, "");
    if (!token || !cleanBase) {
      setUserRole(null);
      setUserData(null);
      setUserName("");
      setIsSuperUser(false);
      setIsLoading(false);
      return;
    }

    const applyUserData = (data) => {
      setUserData(data);
      setUserRole(data.role);
      setIsSuperUser(!!data.is_superuser || data.role?.name?.toLowerCase() === 'admin');

      const resolvedName = resolveUserDisplayName(data);
      if (resolvedName) {
        setUserName(resolvedName);
        localStorage.setItem("user_name", resolvedName);
        healDesignRequests(resolvedName);
      }
      if (data.email) localStorage.setItem("user_email", data.email);
      if (data.mobile_no) localStorage.setItem("user_mobile", data.mobile_no);
      if (data.first_name) localStorage.setItem("user_first_name", data.first_name);
      if (data.last_name) localStorage.setItem("user_last_name", data.last_name);
      if (data.id) localStorage.setItem("user_id", String(data.id));
      if (data.role?.name) localStorage.setItem("user_role", data.role.name);
      localStorage.setItem("user_is_superuser", data.is_superuser ? "true" : "false");
    };

    const cached = getFreshCachedAuth(token, cleanBase);
    if (cached) {
      applyUserData(cached);
      setIsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setIsLoading(true);
    fetchCurrentUser(cleanBase)
      .then(data => {
        if (cancelled || !data) return;
        applyUserData(data);
      })
      .catch(err => {
        if (cancelled) return;
        console.error("Failed to fetch user role:", err);
        setUserRole(null);
        setUserData(null);
        setIsSuperUser(false);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [baseApi, trigger]);

  const permissions = userRole?.permissions || {};
  return { userRole, userData, userName, permissions, isLoading, isSuperUser };
}

export function useModulePermissions(moduleKey) {
  const baseApi = import.meta.env.VITE_BASE_API_URL;
  const { userRole, permissions, isLoading, isSuperUser } = useUserRole(baseApi);

  const isSuper = isSuperUser || userRole?.name?.toLowerCase() === 'admin';
  const modPerms = permissions?.[moduleKey];

  const isTruthy = (val) => val === true || val === 1 || String(val).toLowerCase() === "true";

  // Superuser / Admin gets full unrestricted access across all modules
  if (isSuper) {
    return {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
      userRole,
      permissions,
      isLoading,
      isSuper: true
    };
  }

  // Strictly evaluate configured role permissions for the specific module
  if (modPerms && typeof modPerms === "object") {
    return {
      canView: isTruthy(modPerms.can_view),
      canCreate: isTruthy(modPerms.can_create),
      canEdit: isTruthy(modPerms.can_edit),
      canDelete: isTruthy(modPerms.can_delete),
      userRole,
      permissions,
      isLoading,
      isSuper: false
    };
  }

  // Fallback for roles where permissions dictionary is not yet defined
  return {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true,
    userRole,
    permissions,
    isLoading,
    isSuper: false
  };
}