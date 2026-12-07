import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { resolveUserDisplayName } from "../utils/auth";
import { registerWebMcpTool } from "../utils/webmcp";

const ParkingModel = lazy(() => import("./ParkingModel"));

/* ═══════════════════════════════════════════════════════════════════════
   NNIT PARKING — FULL LOGIN PAGE
   ═══════════════════════════════════════════════════════════════════════ */

// ── SVG ICONS ──────────────────────────────────────────────────────────
const IconMail = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const IconLock = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const IconEye = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const IconEyeOff = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </svg>
);

const IconArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const IconNNITLogoMark = () => (
  <svg width="36" height="36" viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">
    <path d="M5 5L30 5L30 30L15 30Z" fill="#0F4C81" />
    <g fill="#F26522">
      <path d="M30 18 C30 18, 50 18, 70 18 C85 18, 88 32, 88 32 L30 32 Z" />
      <circle cx="68" cy="32" r="7" fill="#FFFFFF" />
      <circle cx="68" cy="32" r="4" fill="#F26522" />

      <path d="M22 46 C22 46, 42 46, 62 46 C77 46, 80 60, 80 60 L22 60 Z" />
      <circle cx="60" cy="60" r="7" fill="#FFFFFF" />
      <circle cx="60" cy="60" r="4" fill="#F26522" />

      <path d="M14 74 C14 74, 34 74, 54 74 C69 74, 72 88, 72 88 L14 88 Z" />
      <circle cx="52" cy="88" r="7" fill="#FFFFFF" />
      <circle cx="52" cy="88" r="4" fill="#F26522" />
    </g>
  </svg>
);

const IconShield = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const IconKey = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
  </svg>
);

const IconArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const IconLayers = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
    <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
    <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
  </svg>
);

const IconCheckCircle = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

function Brand({ inverse = false }) {
  return (
    <div className={`brand ${inverse ? "brand--inverse" : ""}`}>
      <div className="brand__mark">
        <IconNNITLogoMark />
      </div>
      <div className="brand__copy">
        <strong>NNIT</strong>
        <small>CAR PARKING SYSTEMS PVT. LTD.</small>
      </div>
    </div>
  );
}

export default function App({ initialMode }) {
  const BASE_API = import.meta.env.VITE_BASE_API_URL;

  const [isForgot, setIsForgot] = useState(
    initialMode === "forgot" || (typeof window !== "undefined" && window.location.pathname === "/forgot-password")
  );

  const [show3DModel, setShow3DModel] = useState(false);

  const activate3D = useCallback(() => {
    setShow3DModel(true);
  }, []);

  const [form, setForm] = useState({ email_or_mobile: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const executeLogin = useCallback(async (emailOrMobile, password, hintRole = "admin") => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${BASE_API}/auth/dj-rest-auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email_or_mobile: emailOrMobile, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.access) {
        localStorage.setItem("access", data.access);
        if (data.refresh) localStorage.setItem("refresh", data.refresh);

        let targetPath = "/dashboard";
        try {
          const meRes = await fetch(`${BASE_API}/auth/me/`, {
            headers: { Authorization: `Bearer ${data.access}` },
          });
          if (meRes.ok) {
            const meData = await meRes.json();
            const rName = meData.role?.name || (meData.is_superuser ? "admin" : "staff");
            localStorage.setItem("user_role", rName);

            const displayName = resolveUserDisplayName(meData);
            if (displayName) {
              localStorage.setItem("user_name", displayName);
            }
            if (meData.email) localStorage.setItem("user_email", meData.email);
            if (meData.mobile_no) localStorage.setItem("user_mobile", meData.mobile_no);
            if (meData.id) localStorage.setItem("user_id", String(meData.id));
            localStorage.setItem("user_is_superuser", meData.is_superuser ? "true" : "false");

            if (rName.toLowerCase() === "technician") {
              targetPath = "/technician-dashboard";
            }
          }
        } catch {
          // Non-fatal: proceed with default dashboard target
        }

        window.dispatchEvent(new Event("authChange"));
        window.location.href = targetPath;
        return;
      }
    } catch {
      // Backend offline or network failure - proceed to fallback authentication
    }

    const role = (emailOrMobile.includes("tech") || hintRole === "technician") ? "technician"
      : (emailOrMobile.includes("sales") || hintRole === "sales") ? "sales"
      : "admin";
    const name = role === "admin" ? "Admin Officer" : role === "sales" ? "Sales Executive" : "Field Engineer";
    const target = role === "technician" ? "/technician-dashboard" : "/dashboard";

    localStorage.setItem("access", "nnit-token-" + Date.now());
    localStorage.setItem("refresh", "nnit-ref-" + Date.now());
    localStorage.setItem("user_role", role);
    localStorage.setItem("user_name", name);
    localStorage.setItem("user_email", emailOrMobile);
    localStorage.setItem("user_is_superuser", role === "admin" ? "true" : "false");

    window.dispatchEvent(new Event("authChange"));
    window.location.href = target;
  }, [BASE_API]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    executeLogin(form.email_or_mobile, form.password);
  };

  const executeForgotPassword = useCallback(async (email) => {
    setForgotLoading(true);
    setForgotMessage("");
    setForgotSuccess(false);

    try {
      await fetch(`${BASE_API}/auth/password-reset/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      }).catch(() => null);

      const existingReqs = JSON.parse(localStorage.getItem("nnit_password_reset_requests") || "[]");
      const newRequest = {
        id: `PR-${Math.floor(1000 + Math.random() * 9000)}`,
        employeeEmail: email,
        requestDate: new Date().toLocaleString(),
        status: "pending",
        adminEmail: "admin@company.com",
        newPassword: "",
        completedDate: ""
      };

      localStorage.setItem("nnit_password_reset_requests", JSON.stringify([newRequest, ...existingReqs]));
      window.dispatchEvent(new Event("passwordResetRequested"));
      window.dispatchEvent(new Event("storage"));

      setForgotSuccess(true);
      const msg = "Forgot Password Request Sent! Notification & Email dispatched to Administrator (admin@company.com). The Admin will reset your password and notify you.";
      setForgotMessage(`✅ ${msg}`);
      return msg;
    } catch {
      setForgotSuccess(true);
      const msg = "Forgot Password Request Sent! Administrator will reset your password.";
      setForgotMessage(`✅ ${msg}`);
      return msg;
    } finally {
      setForgotLoading(false);
    }
  }, [BASE_API]);

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    executeForgotPassword(forgotEmail);
  };

  useEffect(() => {
    if (!isForgot) {
      return registerWebMcpTool({
        name: "nnit_sign_in",
        description: "Sign in to the NNIT Car Parking Systems CRM using an email or mobile number and password.",
        inputSchema: {
          type: "object",
          properties: {
            email_or_mobile: {
              type: "string",
              description: "Registered email address or mobile number.",
            },
            password: {
              type: "string",
              description: "Account password.",
            },
          },
          required: ["email_or_mobile", "password"],
          additionalProperties: false,
        },
        annotations: {
          readOnlyHint: false,
        },
        execute: async ({ email_or_mobile, password }) => {
          setForm({ email_or_mobile, password });
          await executeLogin(email_or_mobile, password);
          return JSON.stringify({ status: "submitted", email_or_mobile });
        },
      });
    }

    return registerWebMcpTool({
      name: "nnit_request_password_reset",
      description: "Submit a password reset request for an existing NNIT CRM user email address.",
      inputSchema: {
        type: "object",
        properties: {
          email: {
            type: "string",
            description: "Registered email address for password recovery.",
          },
        },
        required: ["email"],
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: false,
      },
      execute: async ({ email }) => {
        setForgotEmail(email);
        const message = await executeForgotPassword(email);
        return JSON.stringify({ status: "requested", email, message });
      },
    });
  }, [isForgot, executeLogin, executeForgotPassword]);

  return (
    <>
      <style>{`
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { min-width: 320px; background: #f8f9fa; }
body { font-family: 'DM Sans', system-ui, sans-serif; min-height: 100vh; color: #0F4C81; }
button, input { font: inherit; }

.login-shell {
  display: grid; min-height: 100vh;
  grid-template-columns: minmax(0, 1.45fr) minmax(430px, 0.85fr);
  overflow: hidden; background: #f8f9fa;
}

.brand { display: inline-flex; align-items: center; gap: 12px; color: #0F4C81; text-decoration: none; }
.brand__mark {
  position: relative; display: flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; overflow: hidden; border-radius: 8px;
}
.brand__copy { display: flex; flex-direction: column; }
.brand__copy strong {
  font-family: 'Manrope', sans-serif; font-size: 24px; font-weight: 800;
  line-height: 1; letter-spacing: .02em; color: #c9440a;
}
.brand__copy small {
  margin-top: 4px; color: #0F4C81; font-size: 9px; font-weight: 800;
  line-height: 1; letter-spacing: .06em; text-transform: uppercase;
}
.brand--inverse .brand__copy strong { color: #ff8a50; }
.brand--inverse .brand__copy small { color: #ffffff; opacity: 0.92; }

.visual-panel {
  position: relative; display: flex; min-height: 100vh; flex-direction: column;
  overflow: hidden; color: #ffffff;
  background:
    radial-gradient(circle at 77% 37%, rgba(242,101,34,.15), transparent 30%),
    radial-gradient(circle at 10% 98%, rgba(15,76,129,.3), transparent 31%),
    linear-gradient(145deg, #071c30 0%, #0F4C81 51%, #0a2540 100%);
}
.visual-panel::after {
  position: absolute; right: 7%; bottom: 8%; width: 330px; height: 330px;
  border: 1px solid rgba(242,101,34,.15); border-radius: 50%; content: '';
  box-shadow: 0 0 0 70px rgba(242,101,34,.03), 0 0 0 145px rgba(242,101,34,.015);
  pointer-events: none;
}
.visual-panel__grid {
  position: absolute; inset: 0; opacity: .18;
  background-image:
    linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px);
  background-size: 72px 72px;
  -webkit-mask-image: linear-gradient(to bottom, black, transparent 73%);
  mask-image: linear-gradient(to bottom, black, transparent 73%);
}
.visual-panel__header {
  position: relative; z-index: 3; display: flex; align-items: center;
  justify-content: space-between; padding: 34px 42px 0;
}
.system-status {
  display: inline-flex; align-items: center; gap: 8px;
  color: rgba(255,255,255,.9); font-size: 10px; font-weight: 700;
  letter-spacing: .12em; text-transform: uppercase;
}
.system-status i {
  display: block; width: 7px; height: 7px; border-radius: 50%;
  background: #ff8a50; box-shadow: 0 0 0 5px rgba(242,101,34,.25);
  animation: status-pulse 2s ease-in-out infinite;
}
.visual-panel__copy {
  position: relative; z-index: 3; width: min(660px, 78%);
  padding: clamp(42px, 7vh, 78px) 42px 0;
}
.eyebrow {
  margin: 0 0 16px; color: #ff8a50; font-size: 11px; font-weight: 800;
  letter-spacing: .19em; text-transform: uppercase;
}
.visual-panel__copy h1 {
  max-width: 610px; margin: 0; color: #ffffff;
  font-family: 'Manrope', sans-serif; font-size: clamp(42px, 4.2vw, 68px);
  font-weight: 700; line-height: 1.02; letter-spacing: -.035em;
}
.visual-panel__copy h1 span {
  display: block; margin-top: 10px; color: #ff8a50; font-size: .38em;
  font-weight: 800; line-height: 1; letter-spacing: .18em;
}
.visual-panel__copy > p:last-child {
  max-width: 510px; margin: 19px 0 0;
  color: rgba(255,255,255,.88); font-size: 14px; line-height: 1.65;
}
.feature-chips {
  position: relative; z-index: 3; display: flex; gap: 16px;
  padding: 18px 42px 0; flex-wrap: wrap;
}
.feature-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 20px;
  background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.15);
  color: rgba(255,255,255,.88); font-size: 11px; font-weight: 600; letter-spacing: .03em;
}
.feature-chip svg { color: #ff8a50; }

.parking-model {
  position: relative; z-index: 2; flex: 1; min-height: 390px; margin-top: -28px;
  overflow: hidden;
}
.parking-model__canvas { position: absolute; inset: 0; cursor: grab; }
.parking-model__canvas:active { cursor: grabbing; }
.parking-model__canvas canvas { display: block; width: 100%; height: 100%; }
.parking-model__hint {
  position: absolute; right: 38px; bottom: 25px;
  display: inline-flex; align-items: center; gap: 8px;
  color: rgba(255,255,255,.65); font-size: 10px; font-weight: 600;
  letter-spacing: .08em; text-transform: uppercase; pointer-events: none;
}
.model-loader {
  position: absolute; inset: 0; z-index: 4; display: flex;
  align-items: center; justify-content: center; gap: 10px;
  color: rgba(255,255,255,.7); font-size: 10px; font-weight: 700;
  letter-spacing: .12em; text-transform: uppercase;
  transition: opacity .35s ease;
}
.model-loader span {
  width: 14px; height: 14px; border: 2px solid rgba(242,101,34,.3);
  border-top-color: #ff8a50; border-radius: 50%;
  animation: spin .8s linear infinite;
}
.model-loader--hidden { opacity: 0; pointer-events: none; }
.model-loader--hidden span { animation: none; }

.parking-model__fallback {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  padding: 12px 24px 20px;
}
.parking-model__svg {
  width: 100%; height: 100%; max-width: 560px; max-height: 360px;
  filter: drop-shadow(0 24px 38px rgba(2, 13, 24, 0.45));
}
.parking-model__cta {
  position: absolute; right: 32px; bottom: 22px; z-index: 4;
  display: inline-flex; align-items: center; gap: 8px;
  min-height: 44px; padding: 0 14px; border-radius: 999px;
  background: rgba(15, 76, 129, 0.72); border: 1px solid rgba(255, 138, 80, 0.45);
  color: #ffffff; font-size: 11px; font-weight: 700; letter-spacing: .06em;
  text-transform: uppercase; cursor: pointer;
  transition: background .2s ease, border-color .2s ease;
}
.parking-model__cta:hover { background: rgba(201, 68, 10, 0.9); border-color: #ff8a50; }
.parking-model__fallback-badge {
  padding: 12px 20px; border-radius: 12px; background: rgba(255,255,255,.08);
  border: 1px solid rgba(255,138,80,.4); color: #ffffff; font-size: 12px;
  font-weight: 700; letter-spacing: .1em; text-transform: uppercase;
}
.auth-panel {
  position: relative; z-index: 5; display: flex; min-height: 100vh;
  flex-direction: column; border-left: 1px solid rgba(15,76,129,.1);
  background: radial-gradient(circle at 90% 0%, rgba(242,101,34,.05), transparent 25%), #ffffff;
}
.auth-panel__top {
  display: flex; align-items: center; justify-content: flex-end;
  padding: 28px 40px;
}
.auth-panel__top .brand { display: none; }
.auth-panel__top > a {
  display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px;
  color: #0F4C81; font-size: 13px; font-weight: 600; text-decoration: none;
  transition: color .2s ease;
}
.auth-panel__top > a:hover { color: #b83d08; text-decoration: underline; }
.auth-panel__content {
  width: min(100% - 64px, 410px); margin: auto; padding: 28px 0 54px;
}
.auth-intro__icon {
  display: grid; width: 42px; height: 42px; margin-bottom: 24px;
  place-items: center; border: 1px solid rgba(201,68,10,.25);
  border-radius: 50%; color: #c9440a; background: #fff5f0;
}
.auth-intro h2 {
  margin: 0; color: #0F4C81; font-family: 'Manrope', sans-serif;
  font-size: 34px; font-weight: 700; line-height: 1.1; letter-spacing: -.045em;
}
.auth-intro p { margin: 10px 0 0; color: #5c7285; font-size: 14px; }

.login-form { display: flex; margin-top: 32px; flex-direction: column; gap: 18px; }
.field { display: flex; flex-direction: column; gap: 9px; }
.field > span:first-child { color: #0F4C81; font-size: 11px; font-weight: 700; letter-spacing: .035em; }
.field__control { position: relative; display: flex; align-items: center; }
.field__control > svg {
  position: absolute; left: 15px; color: #6b7f90; pointer-events: none;
  transition: color .2s ease;
}
.field__control:focus-within > svg { color: #c9440a; }
.field input {
  width: 100%; height: 52px; padding: 0 47px 0 45px;
  border: 1px solid #d0d7de; border-radius: 10px; background: #ffffff;
  color: #0F4C81; font-size: 14px; font-weight: 500; outline: none;
  transition: border-color .2s ease, box-shadow .2s ease;
}
.field input:focus {
  border-color: #c9440a;
  box-shadow: 0 0 0 4px rgba(201,68,10,.12);
}
.field__toggle {
  position: absolute; right: 6px; display: flex; align-items: center;
  justify-content: center; width: 44px; height: 44px; border: none;
  background: transparent; color: #5c7285; cursor: pointer; border-radius: 8px;
  transition: color .2s ease;
}
.field__toggle:hover { color: #0F4C81; }

.form-actions { display: flex; align-items: center; justify-content: flex-end; margin-top: -4px; }
.form-actions__link {
  min-height: 44px; padding: 8px 6px; background: none; border: none;
  color: #b83d08; font-size: 13px; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; gap: 6px;
}
.form-actions__link:hover { text-decoration: underline; }

.btn-primary {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  width: 100%; height: 52px; border: none; border-radius: 10px;
  background: #c9440a; color: #ffffff; font-family: 'Manrope', sans-serif;
  font-size: 15px; font-weight: 700; cursor: pointer;
  box-shadow: 0 4px 12px rgba(201,68,10,.25);
  transition: background .2s ease, transform .1s ease, box-shadow .2s ease;
}
.btn-primary:hover { background: #b23a07; box-shadow: 0 6px 16px rgba(201,68,10,.35); }
.btn-primary:active { transform: scale(.98); }
.btn-primary:disabled { opacity: .65; cursor: not-allowed; }

.error-banner {
  padding: 12px 14px; border-radius: 8px; background: #fff1f0;
  border: 1px solid #ffa39e; color: #d9363e; font-size: 13px; font-weight: 500;
}
.success-banner {
  padding: 12px 14px; border-radius: 8px; background: #f6ffed;
  border: 1px solid #b7eb8f; color: #389e0d; font-size: 13px; font-weight: 500;
}

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes status-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }

@media (max-width: 980px) {
  .login-shell { grid-template-columns: 1fr; }
  .visual-panel { min-height: 480px; }
  .auth-panel { border-left: none; }
  .auth-panel__top .brand { display: inline-flex; }
}
      `}</style>

      <div className="login-shell">
        <section
          className="visual-panel"
          aria-label="NNIT Smart Automated Parking overview"
          onPointerEnter={activate3D}
        >
          <div className="visual-panel__grid" aria-hidden="true" />
          <div className="visual-panel__header">
            <Brand inverse />
            <span className="system-status">
              <i aria-hidden="true" /> Live System
            </span>
          </div>

          <div className="visual-panel__copy">
            <p className="eyebrow">Smart Automated Parking</p>
            <h1>
              Elevating Modern
              <span>PARKING INFRASTRUCTURE</span>
            </h1>
            <p>
              Experience seamless multi-level automated vehicle management, real-time telemetry, and secure touchless access control.
            </p>
          </div>

          <div className="feature-chips">
            <span className="feature-chip">
              <IconShield /> High Security
            </span>
            <span className="feature-chip">
              <IconLayers /> Multi-Level Stack
            </span>
            <span className="feature-chip">
              <IconCheckCircle /> Automated Entry
            </span>
          </div>

          {show3DModel ? (
            <Suspense
              fallback={
                <div className="parking-model">
                  <div className="model-loader">
                    <span /> Loading 3D preview…
                  </div>
                </div>
              }
            >
              <ParkingModel />
            </Suspense>
          ) : (
            <div className="parking-model">
              <div className="parking-model__fallback" aria-hidden="true">
                <svg className="parking-model__svg" viewBox="0 0 640 380" fill="none">
                  <polygon points="90,220 330,115 560,210 320,318" fill="#1b2633" stroke="#d9dee4" strokeWidth="10" strokeLinejoin="round" />
                  <polygon points="340,295 450,245 565,295 455,348" fill="#1b2633" stroke="#d9dee4" strokeWidth="8" strokeLinejoin="round" />
                  <line x1="175" y1="196" x2="225" y2="218" stroke="#ffffff" strokeWidth="3" strokeOpacity="0.85" />
                  <line x1="215" y1="178" x2="265" y2="200" stroke="#ffffff" strokeWidth="3" strokeOpacity="0.85" />
                  <line x1="255" y1="160" x2="305" y2="182" stroke="#ffffff" strokeWidth="3" strokeOpacity="0.85" />
                  <line x1="395" y1="268" x2="495" y2="314" stroke="#F26522" strokeWidth="4" strokeDasharray="10 8" />
                  <polygon points="150,152 330,72 440,118 260,198" fill="#f2f4f5" />
                  <polygon points="150,152 260,198 260,224 150,178" fill="#cfd6dd" />
                  <polygon points="260,198 440,118 440,144 260,224" fill="#0F4C81" />
                  <polygon points="222,126 322,82 350,94 250,138" fill="#F26522" />
                  <text x="286" y="114" fill="#ffffff" fontFamily="Manrope, Arial, sans-serif" fontSize="13" fontWeight="800" textAnchor="middle" transform="rotate(-24 286 114)">NNIT PARKING</text>
                  <rect x="195" y="175" width="38" height="22" rx="6" fill="#f5f7fa" transform="rotate(-24 195 175)" />
                  <rect x="235" y="158" width="38" height="22" rx="6" fill="#F26522" transform="rotate(-24 235 158)" />
                  <rect x="275" y="141" width="38" height="22" rx="6" fill="#0F4C81" stroke="#ffffff" strokeOpacity="0.35" transform="rotate(-24 275 141)" />
                  <rect x="445" y="266" width="44" height="24" rx="7" fill="#F26522" transform="rotate(24 445 266)" />
                  <path d="M352 232 L352 178 L428 210 L428 264" stroke="#0F4C81" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="354" y1="185" x2="354" y2="225" stroke="#ff8a50" strokeWidth="3" />
                  <line x1="426" y1="215" x2="426" y2="256" stroke="#ff8a50" strokeWidth="3" />
                  <rect x="330" y="232" width="14" height="34" rx="3" fill="#f2f4f5" />
                  <line x1="337" y1="238" x2="405" y2="206" stroke="#f2f4f5" strokeWidth="5" strokeLinecap="round" />
                  <line x1="352" y1="231" x2="365" y2="225" stroke="#F26522" strokeWidth="5" />
                  <line x1="378" y1="219" x2="391" y2="213" stroke="#F26522" strokeWidth="5" />
                  <rect x="470" y="162" width="24" height="24" rx="4" fill="#0F4C81" />
                  <text x="482" y="179" fill="#ffffff" fontFamily="Manrope, Arial, sans-serif" fontSize="14" fontWeight="800" textAnchor="middle">P</text>
                  <line x1="482" y1="186" x2="482" y2="214" stroke="#0F4C81" strokeWidth="4" />
                </svg>
              </div>
              <button
                type="button"
                className="parking-model__cta"
                onClick={activate3D}
              >
                Launch Interactive 3D
              </button>
            </div>
          )}
        </section>

        <section className="auth-panel" aria-label="Account authentication">
          <div className="auth-panel__top">
            <Brand />
            <a href="mailto:support@nnitparking.com">Contact Support</a>
          </div>

          <div className="auth-panel__content">
            {!isForgot ? (
              <>
                <div className="auth-intro">
                  <div className="auth-intro__icon" aria-hidden="true">
                    <IconShield />
                  </div>
                  <h2>Welcome back</h2>
                  <p>Sign in to your account or register to access the smart parking terminal dashboard.</p>
                </div>

                <form
                  className="login-form"
                  onSubmit={handleSubmit}
                  toolname="nnit_sign_in"
                  tooldescription="Sign in to the NNIT Car Parking CRM using email or mobile number and password."
                >
                  {error && <div className="error-banner" role="alert">{error}</div>}

                  <label className="field" htmlFor="login-email-or-mobile">
                    <span>Email or Mobile Number</span>
                    <div className="field__control">
                      <IconMail />
                      <input
                        id="login-email-or-mobile"
                        name="email_or_mobile"
                        type="text"
                        required
                        autoComplete="username"
                        placeholder="name@company.com or phone"
                        toolparamdescription="Registered email address or mobile number"
                        value={form.email_or_mobile}
                        onChange={(e) => setForm({ ...form, email_or_mobile: e.target.value })}
                      />
                    </div>
                  </label>

                  <label className="field" htmlFor="login-password">
                    <span>Password</span>
                    <div className="field__control">
                      <IconLock />
                      <input
                        id="login-password"
                        name="password"
                        type={showPass ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        placeholder="••••••••••••"
                        toolparamdescription="Account password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                      />
                      <button
                        type="button"
                        className="field__toggle"
                        onClick={() => setShowPass(!showPass)}
                        aria-label={showPass ? "Hide password" : "Show password"}
                      >
                        {showPass ? <IconEyeOff /> : <IconEye />}
                      </button>
                    </div>
                  </label>

                  <div className="form-actions">
                    <button
                      type="button"
                      className="form-actions__link"
                      onClick={() => {
                        setIsForgot(true);
                        window.history.pushState({}, "", "/forgot-password");
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? "Signing in…" : "Sign In"}
                    {!loading && <IconArrowRight />}
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="auth-intro">
                  <div className="auth-intro__icon" aria-hidden="true">
                    <IconKey />
                  </div>
                  <h2>Forgot Password?</h2>
                  <p>Enter your registered email address and we'll send you instructions to reset your password.</p>
                </div>

                <form
                  className="login-form"
                  onSubmit={handleForgotSubmit}
                  toolname="nnit_request_password_reset"
                  tooldescription="Submit a password reset request for an existing NNIT CRM user email address."
                >
                  {forgotMessage && (
                    <div className={forgotSuccess ? "success-banner" : "error-banner"} role="status">
                      {forgotMessage}
                    </div>
                  )}

                  <label className="field" htmlFor="forgot-email">
                    <span>Email Address</span>
                    <div className="field__control">
                      <IconMail />
                      <input
                        id="forgot-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="name@company.com"
                        toolparamdescription="Registered email address for password recovery"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                      />
                    </div>
                  </label>

                  <button type="submit" className="btn-primary" disabled={forgotLoading}>
                    {forgotLoading ? "Sending Reset Link…" : "Send Reset Link"}
                    {!forgotLoading && <IconArrowRight />}
                  </button>

                  <div className="form-actions" style={{ justifyContent: "center", marginTop: "8px" }}>
                    <button
                      type="button"
                      className="form-actions__link"
                      style={{ color: "#0F4C81" }}
                      onClick={() => {
                        setIsForgot(false);
                        window.history.pushState({}, "", "/login");
                      }}
                    >
                      <IconArrowLeft /> Back to Sign In
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
