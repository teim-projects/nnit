import { useState, useEffect } from 'react';
import { getStoredToken, logoutUser, refreshAccessToken, resolveUserDisplayName, healDesignRequests } from '../utils/auth';

export function useUserRole(baseApi) {
  const [userRole, setUserRole] = useState(null);
  const [userData, setUserData] = useState(null);
  const [userName, setUserName] = useState(() => localStorage.getItem("user_name") || "");
  const [isSuperUser, setIsSuperUser] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    const handleAuthChange = () => {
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

    const fetchMe = async (activeToken) => {
      let res = await fetch(`${cleanBase}/auth/me/`, {
        headers: { Authorization: `Bearer ${activeToken}` }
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
        if (res.status === 401 && getStoredToken() === activeToken) {
          logoutUser(true);
        }
        throw new Error(`Auth check failed (${res.status})`);
      }

      return res.json();
    };

    setIsLoading(true);
    fetchMe(token)
      .then(data => {
        if (cancelled) return;
        setUserData(data);
        setUserRole(data.role);
        setIsSuperUser(!!data.is_superuser || data.role?.name?.toLowerCase() === 'admin');

        // Resolve display name and persist to localStorage
        const resolvedName = resolveUserDisplayName(data);
        if (resolvedName) {
          setUserName(resolvedName);
          localStorage.setItem("user_name", resolvedName);
          // Automatically heal any existing design requests that had placeholder "Sales Person"
          healDesignRequests(resolvedName);
        }
        if (data.email) localStorage.setItem("user_email", data.email);
        if (data.mobile_no) localStorage.setItem("user_mobile", data.mobile_no);
        if (data.first_name) localStorage.setItem("user_first_name", data.first_name);
        if (data.last_name) localStorage.setItem("user_last_name", data.last_name);
        if (data.id) localStorage.setItem("user_id", String(data.id));
        if (data.role?.name) localStorage.setItem("user_role", data.role.name);
        localStorage.setItem("user_is_superuser", data.is_superuser ? "true" : "false");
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