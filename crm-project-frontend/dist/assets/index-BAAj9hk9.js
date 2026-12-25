const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/ParkingModel-D9eXXZ3i.js","assets/react-vendor-Cpx8G7Gp.js","assets/three-vendor-C3tXOsyZ.js","assets/AuthenticatedLayout-D9e1JDzE.js","assets/AuthenticatedLayout-DGMy_Zmn.css","assets/Dashboard-CPgLLCBl.js","assets/Base-D0_d2e_f.js","assets/icons-vendor-BDUZnqLr.js","assets/ui-vendor-B_N1LZMB.js","assets/useAuth-MxgOedY5.js","assets/charts-vendor-Dbdl3ksn.js","assets/Register-BVkSDKCh.js","assets/ProfileSection-CuvuvQhT.js","assets/ForgotPassword-BrWou7iI.js","assets/ResetPasswordConfirm-D7Aefg7b.js","assets/Accounts-CrQtoYXh.js","assets/TableView-ChJpfM_b.js","assets/Customer-CsPLryc8.js","assets/Lead-Cesqsntu.js","assets/Quotation-DYsevG-B.js","assets/index-B9ygI19o.js","assets/SendEmailModal-BdAw6S9m.js","assets/emailTemplates-BtVlfrtg.js","assets/Invoice-BFngLs84.js","assets/Amc-C-OQlh6B.js","assets/ParkingProducts-DFGB-7yD.js","assets/TermsManagement-C2p35rR3.js","assets/FollowupManagement-B_UtXKmT.js","assets/AddLeadFollowUpForm-C6UeWKni.js","assets/RoleAccessManagement-Dl-bTkB7.js","assets/navigationConfig-CB70KTJf.js","assets/ReportsAnalytics-ryXib0NJ.js","assets/DesignManagement-d8a6Qbtc.js","assets/SalesRevisionModal-dM2mh6xR.js","assets/designRequestSync-BkBBdsG8.js","assets/SearchableSelect-C5oU22i7.js","assets/DesignerUploadModal-rD6CmhWU.js","assets/DesignerQueue-BVuIP-Tn.js","assets/DesignerSend-CNwARmQU.js","assets/TechnicianPage-Dq2g_EIm.js","assets/ServicePage-CSY2Z0gW.js","assets/gstValidation-CJhn2KNp.js","assets/servicePdfGenerator-D5x35rBJ.js","assets/TemplateManagement-BCEiXpsa.js","assets/TechnicianWorkList-CKfxAZv6.js","assets/CompletedWorkList-BQiRGOtP.js","assets/TechnicianDashboard--VHeRtf3.js","assets/CpaasConsole-p4ZpcZ7T.js","assets/cpaasService-B6V7F0u9.js","assets/axios-m7clJrbo.js","assets/InventoryDashboard-23a82tui.js","assets/inventoryService-MTGOo48Y.js","assets/InventoryIntelligenceDashboard-B8MDT-ha.js","assets/InventoryMasters--JPRBM2i.js","assets/InventoryProcurement-Dng3aqcp.js","assets/InventoryMaterialMovement-lcI08Nmw.js","assets/StockSummaryPage-DglU4Yue.js","assets/StockRecordPage-9RGogIyV.js","assets/BOMManagementPage-C6iEc9HR.js","assets/InventoryReportsPage-6h51moFw.js"])))=>i.map(i=>d[i]);
import{r as n,j as e,B as ce,u as de,h as pe,i as s,N as k,l as me}from"./react-vendor-Cpx8G7Gp.js";(function(){const o=document.createElement("link").relList;if(o&&o.supports&&o.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))t(a);new MutationObserver(a=>{for(const d of a)if(d.type==="childList")for(const m of d.addedNodes)m.tagName==="LINK"&&m.rel==="modulepreload"&&t(m)}).observe(document,{childList:!0,subtree:!0});function l(a){const d={};return a.integrity&&(d.integrity=a.integrity),a.referrerPolicy&&(d.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?d.credentials="include":a.crossOrigin==="anonymous"?d.credentials="omit":d.credentials="same-origin",d}function t(a){if(a.ep)return;a.ep=!0;const d=l(a);fetch(a.href,d)}})();const he="modulepreload",ue=function(r){return"/"+r},H={},c=function(o,l,t){let a=Promise.resolve();if(l&&l.length>0){let j=function(h){return Promise.all(h.map(f=>Promise.resolve(f).then(g=>({status:"fulfilled",value:g}),g=>({status:"rejected",reason:g}))))};document.getElementsByTagName("link");const m=document.querySelector("meta[property=csp-nonce]"),x=m?.nonce||m?.getAttribute("nonce");a=j(l.map(h=>{if(h=ue(h),h in H)return;H[h]=!0;const f=h.endsWith(".css"),g=f?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${h}"]${g}`))return;const p=document.createElement("link");if(p.rel=f?"stylesheet":he,f||(p.as="script"),p.crossOrigin="",p.href=h,x&&p.setAttribute("nonce",x),document.head.appendChild(p),f)return new Promise((v,S)=>{p.addEventListener("load",v),p.addEventListener("error",()=>S(new Error(`Unable to preload CSS for ${h}`)))})}))}function d(m){const x=new Event("vite:preloadError",{cancelable:!0});if(x.payload=m,window.dispatchEvent(x),!x.defaultPrevented)throw m}return a.then(m=>{for(const x of m||[])x.status==="rejected"&&d(x.reason);return o().catch(d)})};function ot(r=!0){localStorage.removeItem("access"),localStorage.removeItem("access_token"),localStorage.removeItem("refresh"),localStorage.removeItem("token"),localStorage.removeItem("authToken"),localStorage.removeItem("user_role"),localStorage.removeItem("user_name"),localStorage.removeItem("user_email"),localStorage.removeItem("user_mobile"),localStorage.removeItem("user_first_name"),localStorage.removeItem("user_last_name"),localStorage.removeItem("user_id"),localStorage.removeItem("user_is_superuser"),window.dispatchEvent(new Event("authChange")),r&&window.location.pathname!=="/login"&&(window.location.href="/login")}function Z(){const r=[localStorage.getItem("access"),localStorage.getItem("access_token"),localStorage.getItem("token"),localStorage.getItem("authToken")];for(const o of r)if(o&&o!=="null"&&o!=="undefined"&&o.trim()!=="")return o;return""}let C=null;async function it(r){const o=localStorage.getItem("refresh"),l=(r||"https://chronolms.com").replace(/\/$/,"");return!o||o==="null"||o==="undefined"||!l?"":(C||(C=fetch(`${l}/token/refresh/`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({refresh:o})}).then(async t=>{if(!t.ok)return"";const a=await t.json().catch(()=>({})),d=a.access||a.access_token||"";return d&&(localStorage.setItem("access",d),a.refresh&&localStorage.setItem("refresh",a.refresh)),d}).catch(()=>"").finally(()=>{C=null})),C)}function se(r){if(!r)return"";const o=(r.first_name||"").trim(),l=(r.last_name||"").trim();if(o||l)return`${o} ${l}`.trim();if(r.full_name)return r.full_name.trim();if(r.username&&!r.username.includes("@"))return r.username.trim();if(r.email){const t=r.email.split("@")[0];return t.replace(/[._-]+/g," ").split(" ").map(d=>d.charAt(0).toUpperCase()+d.slice(1)).join(" ")||t}return r.mobile_no?`User (${r.mobile_no})`:r.role?.name?`${r.role.name} Staff`:""}function oe(){const r=localStorage.getItem("user_name");if(r&&r!=="Sales Person"&&r!=="null"&&r!=="undefined")return r;const o=localStorage.getItem("user_email");if(o)return o.split("@")[0].replace(/[._-]+/g," ").split(" ").map(a=>a.charAt(0).toUpperCase()+a.slice(1)).join(" ");const l=localStorage.getItem("user_role");return l?`${l.charAt(0).toUpperCase()+l.slice(1)} Person`:"Sales Person"}function at(r){const o=r||oe();if(!(!o||o==="Sales Person"))try{const l=localStorage.getItem("nnit_design_requests");if(!l)return;const t=JSON.parse(l);let a=!1;const d=t.map(m=>!m.salesPersonName||m.salesPersonName==="Sales Person"?(a=!0,{...m,salesPersonName:o}):m);a&&(localStorage.setItem("nnit_design_requests",JSON.stringify(d)),window.dispatchEvent(new Event("designRequestUpdated")))}catch(l){console.warn("Could not heal design requests:",l)}}function lt(r,{userRole:o,isSuperUser:l,userName:t,userData:a,userEmail:d,userId:m}={}){if(!r)return!1;const x=(o?.name||localStorage.getItem("user_role")||"").trim().toLowerCase();if(l||localStorage.getItem("user_is_superuser")==="true"||["admin","superadmin","super admin","sub-admin","sub admin"].includes(x))return!0;const h=String(m||a?.id||localStorage.getItem("user_id")||""),f=(d||a?.email||localStorage.getItem("user_email")||"").trim().toLowerCase(),g=(t||se(a)||oe()||"").trim().toLowerCase();if(h&&(String(r.created_by_id)===h||String(r.userId)===h)||f&&r.salesPersonEmail&&r.salesPersonEmail.trim().toLowerCase()===f)return!0;const p=(r.salesPersonName||"").trim().toLowerCase();if(p&&p!=="sales person"&&g&&(p===g||p.includes(g)||g.includes(p)))return!0;const v=(a?.first_name||localStorage.getItem("user_first_name")||"").trim().toLowerCase(),S=(a?.last_name||localStorage.getItem("user_last_name")||"").trim().toLowerCase();return!!(v.length>=2&&p&&p!=="sales person"&&p.includes(v)||S.length>=2&&p&&p!=="sales person"&&p.includes(S)||h&&(String(r.assigned_to_id||r.assign_to)===h||String(r.created_by)===h))}function ct(r,o){if(!r||!o)return!1;if(r.id&&o.id&&String(r.id).trim().toLowerCase()===String(o.id).trim().toLowerCase()||r.reqNo&&o.reqNo&&String(r.reqNo).trim().toLowerCase()===String(o.reqNo).trim().toLowerCase())return!0;const l=r.leadId!==null&&r.leadId!==void 0&&r.leadId!==""&&r.leadId!=="null"&&r.leadId!=="undefined"?String(r.leadId).trim():null,t=o.leadId!==null&&o.leadId!==void 0&&o.leadId!==""&&o.leadId!=="null"&&o.leadId!=="undefined"?String(o.leadId).trim():null;return!!(l&&t&&l===t)}function xe(){return typeof document<"u"&&document.modelContext?document.modelContext:typeof navigator<"u"&&navigator.modelContext?navigator.modelContext:null}function D(r){const o=xe();if(!o||typeof o.registerTool!="function")return()=>{};const l=typeof AbortController<"u"?new AbortController:null;try{const t={name:r.name,description:r.description,inputSchema:r.inputSchema,annotations:r.annotations,execute:r.execute};l?o.registerTool(t,{signal:l.signal}):o.registerTool(t)}catch{}return()=>{try{l?l.abort():typeof o.unregisterTool=="function"&&o.unregisterTool(r.name)}catch{}}}function fe(){return D({name:"nnit_get_portal_status",description:"Returns the current NNIT Car Parking CRM route, authentication status, and available public actions.",inputSchema:{type:"object",properties:{},additionalProperties:!1},annotations:{readOnlyHint:!0},execute:async()=>{const r=!!localStorage.getItem("access");return JSON.stringify({application:"NNIT Car Parking Systems CRM",pathname:window.location.pathname,authenticated:r,role:r?localStorage.getItem("user_role")||"staff":null})}})}const ge=n.lazy(()=>c(()=>import("./ParkingModel-D9eXXZ3i.js"),__vite__mapDeps([0,1,2]))),K=()=>e.jsxs("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("rect",{width:"20",height:"16",x:"2",y:"4",rx:"2"}),e.jsx("path",{d:"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"})]}),_e=()=>e.jsxs("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2"}),e.jsx("path",{d:"M7 11V7a5 5 0 0 1 10 0v4"})]}),je=()=>e.jsxs("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("path",{d:"M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"}),e.jsx("circle",{cx:"12",cy:"12",r:"3"})]}),ye=()=>e.jsxs("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("path",{d:"M9.88 9.88a3 3 0 1 0 4.24 4.24"}),e.jsx("path",{d:"M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"}),e.jsx("path",{d:"M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"}),e.jsx("line",{x1:"2",x2:"22",y1:"2",y2:"22"})]}),G=()=>e.jsxs("svg",{width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("path",{d:"M5 12h14"}),e.jsx("path",{d:"m12 5 7 7-7 7"})]}),be=()=>e.jsxs("svg",{width:"36",height:"36",viewBox:"0 0 100 100",fill:"none","aria-hidden":"true",focusable:"false",children:[e.jsx("path",{d:"M5 5L30 5L30 30L15 30Z",fill:"#0F4C81"}),e.jsxs("g",{fill:"#F26522",children:[e.jsx("path",{d:"M30 18 C30 18, 50 18, 70 18 C85 18, 88 32, 88 32 L30 32 Z"}),e.jsx("circle",{cx:"68",cy:"32",r:"7",fill:"#FFFFFF"}),e.jsx("circle",{cx:"68",cy:"32",r:"4",fill:"#F26522"}),e.jsx("path",{d:"M22 46 C22 46, 42 46, 62 46 C77 46, 80 60, 80 60 L22 60 Z"}),e.jsx("circle",{cx:"60",cy:"60",r:"7",fill:"#FFFFFF"}),e.jsx("circle",{cx:"60",cy:"60",r:"4",fill:"#F26522"}),e.jsx("path",{d:"M14 74 C14 74, 34 74, 54 74 C69 74, 72 88, 72 88 L14 88 Z"}),e.jsx("circle",{cx:"52",cy:"88",r:"7",fill:"#FFFFFF"}),e.jsx("circle",{cx:"52",cy:"88",r:"4",fill:"#F26522"})]})]}),Q=()=>e.jsxs("svg",{width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}),e.jsx("path",{d:"m9 12 2 2 4-4"})]}),ve=()=>e.jsx("svg",{width:"20",height:"20",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:e.jsx("path",{d:"m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"})}),we=()=>e.jsxs("svg",{width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("line",{x1:"19",y1:"12",x2:"5",y2:"12"}),e.jsx("polyline",{points:"12 19 5 12 12 5"})]}),ke=()=>e.jsxs("svg",{width:"14",height:"14",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("path",{d:"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"}),e.jsx("path",{d:"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"}),e.jsx("path",{d:"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"})]}),Se=()=>e.jsxs("svg",{width:"14",height:"14",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:[e.jsx("circle",{cx:"12",cy:"12",r:"10"}),e.jsx("path",{d:"m9 12 2 2 4-4"})]});function Y({inverse:r=!1}){return e.jsxs("div",{className:`brand ${r?"brand--inverse":""}`,children:[e.jsx("div",{className:"brand__mark",children:e.jsx(be,{})}),e.jsxs("div",{className:"brand__copy",children:[e.jsx("strong",{children:"NNIT"}),e.jsx("small",{children:"CAR PARKING SYSTEMS PVT. LTD."})]})]})}function Ie({initialMode:r}){const o="https://chronolms.com",[l,t]=n.useState(r==="forgot"||typeof window<"u"&&window.location.pathname==="/forgot-password"),[a,d]=n.useState(!1),m=n.useCallback(()=>{d(!0)},[]),[x,j]=n.useState({email_or_mobile:"",password:""}),[h,f]=n.useState(""),[g,p]=n.useState(!1),[v,S]=n.useState(!1),[V,W]=n.useState(""),[R,q]=n.useState(!1),[B,T]=n.useState(""),[ie,z]=n.useState(!1),F=n.useCallback(async(u,b)=>{p(!0),f("");const N=o.replace(/\/$/,"");try{const E=await fetch(`${N}/auth/dj-rest-auth/login/`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email_or_mobile:u.trim(),password:b})}),y=await E.json().catch(()=>({})),M=y.access||y.access_token||"";if(!E.ok||!M){const P=Array.isArray(y?.non_field_errors)&&y.non_field_errors[0]||y?.detail||y?.error||Array.isArray(y?.email_or_mobile)&&y.email_or_mobile[0]||Array.isArray(y?.password)&&y.password[0]||"Invalid email/mobile or password.";f(String(P)),p(!1);return}localStorage.setItem("access",M),y.refresh&&localStorage.setItem("refresh",y.refresh);let $="/dashboard";try{const P=await fetch(`${N}/auth/me/`,{headers:{Authorization:`Bearer ${M}`}});if(P.ok){const _=await P.json(),U=_.role?.name||(_.is_superuser?"admin":"staff");localStorage.setItem("user_role",U);const J=se(_);J&&localStorage.setItem("user_name",J),_.email&&localStorage.setItem("user_email",_.email),_.mobile_no&&localStorage.setItem("user_mobile",_.mobile_no),_.first_name&&localStorage.setItem("user_first_name",_.first_name),_.last_name&&localStorage.setItem("user_last_name",_.last_name),_.id&&localStorage.setItem("user_id",String(_.id)),localStorage.setItem("user_is_superuser",_.is_superuser?"true":"false"),U.toLowerCase()==="technician"&&($="/technician-dashboard")}}catch{}window.dispatchEvent(new Event("authChange")),window.location.href=$}catch{f("Unable to reach the server. Please verify the backend is running and try again."),p(!1)}},[o]),ae=async u=>{u.preventDefault(),F(x.email_or_mobile,x.password)},O=n.useCallback(async u=>{q(!0),T(""),z(!1);try{await fetch(`${o}/auth/password-reset/`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:u})}).catch(()=>null);const b=JSON.parse(localStorage.getItem("nnit_password_reset_requests")||"[]"),N={id:`PR-${Math.floor(1e3+Math.random()*9e3)}`,employeeEmail:u,requestDate:new Date().toLocaleString(),status:"pending",adminEmail:"admin@company.com",newPassword:"",completedDate:""};localStorage.setItem("nnit_password_reset_requests",JSON.stringify([N,...b])),window.dispatchEvent(new Event("passwordResetRequested")),window.dispatchEvent(new Event("storage")),z(!0);const E="Forgot Password Request Sent! Notification & Email dispatched to Administrator (admin@company.com). The Admin will reset your password and notify you.";return T(`✅ ${E}`),E}catch{z(!0);const b="Forgot Password Request Sent! Administrator will reset your password.";return T(`✅ ${b}`),b}finally{q(!1)}},[o]),le=async u=>{u.preventDefault(),O(V)};return n.useEffect(()=>D(l?{name:"nnit_request_password_reset",description:"Submit a password reset request for an existing NNIT CRM user email address.",inputSchema:{type:"object",properties:{email:{type:"string",description:"Registered email address for password recovery."}},required:["email"],additionalProperties:!1},annotations:{readOnlyHint:!1},execute:async({email:u})=>{W(u);const b=await O(u);return JSON.stringify({status:"requested",email:u,message:b})}}:{name:"nnit_sign_in",description:"Sign in to the NNIT Car Parking Systems CRM using an email or mobile number and password.",inputSchema:{type:"object",properties:{email_or_mobile:{type:"string",description:"Registered email address or mobile number."},password:{type:"string",description:"Account password."}},required:["email_or_mobile","password"],additionalProperties:!1},annotations:{readOnlyHint:!1},execute:async({email_or_mobile:u,password:b})=>(j({email_or_mobile:u,password:b}),await F(u,b),JSON.stringify({status:"submitted",email_or_mobile:u}))}),[l,F,O]),e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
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
      `}),e.jsxs("div",{className:"login-shell",children:[e.jsxs("section",{className:"visual-panel","aria-label":"NNIT Smart Automated Parking overview",onPointerEnter:m,children:[e.jsx("div",{className:"visual-panel__grid","aria-hidden":"true"}),e.jsxs("div",{className:"visual-panel__header",children:[e.jsx(Y,{inverse:!0}),e.jsxs("span",{className:"system-status",children:[e.jsx("i",{"aria-hidden":"true"})," Live System"]})]}),e.jsxs("div",{className:"visual-panel__copy",children:[e.jsx("p",{className:"eyebrow",children:"Smart Automated Parking"}),e.jsxs("h1",{children:["Elevating Modern",e.jsx("span",{children:"PARKING INFRASTRUCTURE"})]}),e.jsx("p",{children:"Experience seamless multi-level automated vehicle management, real-time telemetry, and secure touchless access control."})]}),e.jsxs("div",{className:"feature-chips",children:[e.jsxs("span",{className:"feature-chip",children:[e.jsx(Q,{})," High Security"]}),e.jsxs("span",{className:"feature-chip",children:[e.jsx(ke,{})," Multi-Level Stack"]}),e.jsxs("span",{className:"feature-chip",children:[e.jsx(Se,{})," Automated Entry"]})]}),a?e.jsx(n.Suspense,{fallback:e.jsx("div",{className:"parking-model",children:e.jsxs("div",{className:"model-loader",children:[e.jsx("span",{})," Loading 3D preview…"]})}),children:e.jsx(ge,{})}):e.jsxs("div",{className:"parking-model",children:[e.jsx("div",{className:"parking-model__fallback","aria-hidden":"true",children:e.jsxs("svg",{className:"parking-model__svg",viewBox:"0 0 640 380",fill:"none",children:[e.jsx("polygon",{points:"90,220 330,115 560,210 320,318",fill:"#1b2633",stroke:"#d9dee4",strokeWidth:"10",strokeLinejoin:"round"}),e.jsx("polygon",{points:"340,295 450,245 565,295 455,348",fill:"#1b2633",stroke:"#d9dee4",strokeWidth:"8",strokeLinejoin:"round"}),e.jsx("line",{x1:"175",y1:"196",x2:"225",y2:"218",stroke:"#ffffff",strokeWidth:"3",strokeOpacity:"0.85"}),e.jsx("line",{x1:"215",y1:"178",x2:"265",y2:"200",stroke:"#ffffff",strokeWidth:"3",strokeOpacity:"0.85"}),e.jsx("line",{x1:"255",y1:"160",x2:"305",y2:"182",stroke:"#ffffff",strokeWidth:"3",strokeOpacity:"0.85"}),e.jsx("line",{x1:"395",y1:"268",x2:"495",y2:"314",stroke:"#F26522",strokeWidth:"4",strokeDasharray:"10 8"}),e.jsx("polygon",{points:"150,152 330,72 440,118 260,198",fill:"#f2f4f5"}),e.jsx("polygon",{points:"150,152 260,198 260,224 150,178",fill:"#cfd6dd"}),e.jsx("polygon",{points:"260,198 440,118 440,144 260,224",fill:"#0F4C81"}),e.jsx("polygon",{points:"222,126 322,82 350,94 250,138",fill:"#F26522"}),e.jsx("text",{x:"286",y:"114",fill:"#ffffff",fontFamily:"Manrope, Arial, sans-serif",fontSize:"13",fontWeight:"800",textAnchor:"middle",transform:"rotate(-24 286 114)",children:"NNIT PARKING"}),e.jsx("rect",{x:"195",y:"175",width:"38",height:"22",rx:"6",fill:"#f5f7fa",transform:"rotate(-24 195 175)"}),e.jsx("rect",{x:"235",y:"158",width:"38",height:"22",rx:"6",fill:"#F26522",transform:"rotate(-24 235 158)"}),e.jsx("rect",{x:"275",y:"141",width:"38",height:"22",rx:"6",fill:"#0F4C81",stroke:"#ffffff",strokeOpacity:"0.35",transform:"rotate(-24 275 141)"}),e.jsx("rect",{x:"445",y:"266",width:"44",height:"24",rx:"7",fill:"#F26522",transform:"rotate(24 445 266)"}),e.jsx("path",{d:"M352 232 L352 178 L428 210 L428 264",stroke:"#0F4C81",strokeWidth:"7",strokeLinecap:"round",strokeLinejoin:"round"}),e.jsx("line",{x1:"354",y1:"185",x2:"354",y2:"225",stroke:"#ff8a50",strokeWidth:"3"}),e.jsx("line",{x1:"426",y1:"215",x2:"426",y2:"256",stroke:"#ff8a50",strokeWidth:"3"}),e.jsx("rect",{x:"330",y:"232",width:"14",height:"34",rx:"3",fill:"#f2f4f5"}),e.jsx("line",{x1:"337",y1:"238",x2:"405",y2:"206",stroke:"#f2f4f5",strokeWidth:"5",strokeLinecap:"round"}),e.jsx("line",{x1:"352",y1:"231",x2:"365",y2:"225",stroke:"#F26522",strokeWidth:"5"}),e.jsx("line",{x1:"378",y1:"219",x2:"391",y2:"213",stroke:"#F26522",strokeWidth:"5"}),e.jsx("rect",{x:"470",y:"162",width:"24",height:"24",rx:"4",fill:"#0F4C81"}),e.jsx("text",{x:"482",y:"179",fill:"#ffffff",fontFamily:"Manrope, Arial, sans-serif",fontSize:"14",fontWeight:"800",textAnchor:"middle",children:"P"}),e.jsx("line",{x1:"482",y1:"186",x2:"482",y2:"214",stroke:"#0F4C81",strokeWidth:"4"})]})}),e.jsx("button",{type:"button",className:"parking-model__cta",onClick:m,children:"Launch Interactive 3D"})]})]}),e.jsxs("section",{className:"auth-panel","aria-label":"Account authentication",children:[e.jsxs("div",{className:"auth-panel__top",children:[e.jsx(Y,{}),e.jsx("a",{href:"mailto:support@nnitparking.com",children:"Contact Support"})]}),e.jsx("div",{className:"auth-panel__content",children:l?e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"auth-intro",children:[e.jsx("div",{className:"auth-intro__icon","aria-hidden":"true",children:e.jsx(ve,{})}),e.jsx("h2",{children:"Forgot Password?"}),e.jsx("p",{children:"Enter your registered email address and we'll send you instructions to reset your password."})]}),e.jsxs("form",{className:"login-form",onSubmit:le,toolname:"nnit_request_password_reset",tooldescription:"Submit a password reset request for an existing NNIT CRM user email address.",children:[B&&e.jsx("div",{className:ie?"success-banner":"error-banner",role:"status",children:B}),e.jsxs("label",{className:"field",htmlFor:"forgot-email",children:[e.jsx("span",{children:"Email Address"}),e.jsxs("div",{className:"field__control",children:[e.jsx(K,{}),e.jsx("input",{id:"forgot-email",name:"email",type:"email",required:!0,autoComplete:"email",placeholder:"name@company.com",toolparamdescription:"Registered email address for password recovery",value:V,onChange:u=>W(u.target.value)})]})]}),e.jsxs("button",{type:"submit",className:"btn-primary",disabled:R,children:[R?"Sending Reset Link…":"Send Reset Link",!R&&e.jsx(G,{})]}),e.jsx("div",{className:"form-actions",style:{justifyContent:"center",marginTop:"8px"},children:e.jsxs("button",{type:"button",className:"form-actions__link",style:{color:"#0F4C81"},onClick:()=>{t(!1),window.history.pushState({},"","/login")},children:[e.jsx(we,{})," Back to Sign In"]})})]})]}):e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"auth-intro",children:[e.jsx("div",{className:"auth-intro__icon","aria-hidden":"true",children:e.jsx(Q,{})}),e.jsx("h2",{children:"Welcome back"}),e.jsx("p",{children:"Sign in to your account or register to access the smart parking terminal dashboard."})]}),e.jsxs("form",{className:"login-form",onSubmit:ae,toolname:"nnit_sign_in",tooldescription:"Sign in to the NNIT Car Parking CRM using email or mobile number and password.",children:[h&&e.jsx("div",{className:"error-banner",role:"alert",children:h}),e.jsxs("label",{className:"field",htmlFor:"login-email-or-mobile",children:[e.jsx("span",{children:"Email or Mobile Number"}),e.jsxs("div",{className:"field__control",children:[e.jsx(K,{}),e.jsx("input",{id:"login-email-or-mobile",name:"email_or_mobile",type:"text",required:!0,autoComplete:"username",placeholder:"name@company.com or phone",toolparamdescription:"Registered email address or mobile number",value:x.email_or_mobile,onChange:u=>j({...x,email_or_mobile:u.target.value})})]})]}),e.jsxs("label",{className:"field",htmlFor:"login-password",children:[e.jsx("span",{children:"Password"}),e.jsxs("div",{className:"field__control",children:[e.jsx(_e,{}),e.jsx("input",{id:"login-password",name:"password",type:v?"text":"password",required:!0,autoComplete:"current-password",placeholder:"••••••••••••",toolparamdescription:"Account password",value:x.password,onChange:u=>j({...x,password:u.target.value})}),e.jsx("button",{type:"button",className:"field__toggle",onClick:()=>S(!v),"aria-label":v?"Hide password":"Show password",children:v?e.jsx(ye,{}):e.jsx(je,{})})]})]}),e.jsx("div",{className:"form-actions",children:e.jsx("button",{type:"button",className:"form-actions__link",onClick:()=>{t(!0),window.history.pushState({},"","/forgot-password")},children:"Forgot password?"})}),e.jsxs("button",{type:"submit",className:"btn-primary",disabled:g,children:[g?"Signing in…":"Sign In",!g&&e.jsx(G,{})]})]})]})})]})]})]})}const Ee=n.lazy(()=>c(()=>import("./AuthenticatedLayout-D9e1JDzE.js"),__vite__mapDeps([3,1,4]))),Le=n.lazy(()=>c(()=>import("./Dashboard-CPgLLCBl.js"),__vite__mapDeps([5,1,6,7,8,9,10]))),Ne=n.lazy(()=>c(()=>import("./Register-BVkSDKCh.js"),__vite__mapDeps([11,1]))),Pe=n.lazy(()=>c(()=>import("./ProfileSection-CuvuvQhT.js"),__vite__mapDeps([12,1,7]))),Ce=n.lazy(()=>c(()=>import("./ForgotPassword-BrWou7iI.js"),__vite__mapDeps([13,1]))),Ae=n.lazy(()=>c(()=>import("./ResetPasswordConfirm-D7Aefg7b.js"),__vite__mapDeps([14,1]))),Re=n.lazy(()=>c(()=>import("./Accounts-CrQtoYXh.js"),__vite__mapDeps([15,1,6,7,8,16,9]))),Te=n.lazy(()=>c(()=>import("./Customer-CsPLryc8.js"),__vite__mapDeps([17,1,6,7,16,8,9]))),ze=n.lazy(()=>c(()=>import("./Lead-Cesqsntu.js"),__vite__mapDeps([18,1,6,7,16,8,9]))),Fe=n.lazy(()=>c(()=>import("./Quotation-DYsevG-B.js"),__vite__mapDeps([19,1,6,7,20,8,21,22,9]))),Oe=n.lazy(()=>c(()=>import("./Invoice-BFngLs84.js"),__vite__mapDeps([23,1,6,7,20,21,22,8,9]))),Me=n.lazy(()=>c(()=>import("./Amc-C-OQlh6B.js"),__vite__mapDeps([24,1,6,7,9,8]))),De=n.lazy(()=>c(()=>import("./ParkingProducts-DFGB-7yD.js"),__vite__mapDeps([25,1,7,20,8,6,9]))),Ve=n.lazy(()=>c(()=>import("./TermsManagement-C2p35rR3.js"),__vite__mapDeps([26,1,20,8,7]))),We=n.lazy(()=>c(()=>import("./FollowupManagement-B_UtXKmT.js"),__vite__mapDeps([27,1,6,7,8,28,9]))),qe=n.lazy(()=>c(()=>import("./RoleAccessManagement-Dl-bTkB7.js"),__vite__mapDeps([29,1,9,30,7,8]))),X=n.lazy(()=>c(()=>import("./ReportsAnalytics-ryXib0NJ.js"),__vite__mapDeps([31,1,6,7,8,10]))),Be=n.lazy(()=>c(()=>import("./DesignManagement-d8a6Qbtc.js"),__vite__mapDeps([32,1,7,8,6,9,33,34,35,36]))),$e=n.lazy(()=>c(()=>import("./DesignerQueue-BVuIP-Tn.js"),__vite__mapDeps([37,1,7,8,6,9,34,36]))),Ue=n.lazy(()=>c(()=>import("./DesignerSend-CNwARmQU.js"),__vite__mapDeps([38,1,6,7,16,33,9,34,35,8]))),Je=n.lazy(()=>c(()=>import("./TechnicianPage-Dq2g_EIm.js"),__vite__mapDeps([39,1,6,7,8]))),He=n.lazy(()=>c(()=>import("./ServicePage-CSY2Z0gW.js"),__vite__mapDeps([40,1,6,7,8,35,41,42]))),Ze=n.lazy(()=>c(()=>import("./TemplateManagement-BCEiXpsa.js"),__vite__mapDeps([43,1,6,7,22,8]))),ee=n.lazy(()=>c(()=>import("./TechnicianWorkList-CKfxAZv6.js"),__vite__mapDeps([44,1,42,7,8]))),Ke=n.lazy(()=>c(()=>import("./CompletedWorkList-BQiRGOtP.js"),__vite__mapDeps([45,1,42,7,8]))),Ge=n.lazy(()=>c(()=>import("./TechnicianDashboard--VHeRtf3.js"),__vite__mapDeps([46,1,42,7,8,10]))),Qe=n.lazy(()=>c(()=>import("./CpaasConsole-p4ZpcZ7T.js"),__vite__mapDeps([47,1,8,7,6,9,48,49,20]))),te=n.lazy(()=>c(()=>import("./InventoryDashboard-23a82tui.js"),__vite__mapDeps([50,1,51,20,8,7,10]))),Ye=n.lazy(()=>c(()=>import("./InventoryIntelligenceDashboard-B8MDT-ha.js"),__vite__mapDeps([52,1,51,20,7,10]))),I=n.lazy(()=>c(()=>import("./InventoryMasters--JPRBM2i.js"),__vite__mapDeps([53,1,8,51,20,7]))),A=n.lazy(()=>c(()=>import("./InventoryProcurement-Dng3aqcp.js"),__vite__mapDeps([54,1,8,51,20,7]))),L=n.lazy(()=>c(()=>import("./InventoryMaterialMovement-lcI08Nmw.js"),__vite__mapDeps([55,1,8,51,20,7]))),Xe=n.lazy(()=>c(()=>import("./StockSummaryPage-DglU4Yue.js"),__vite__mapDeps([56,1,51,20,7]))),et=n.lazy(()=>c(()=>import("./StockRecordPage-9RGogIyV.js"),__vite__mapDeps([57,1,51,20,7]))),re=n.lazy(()=>c(()=>import("./BOMManagementPage-C6iEc9HR.js"),__vite__mapDeps([58,1,8,51,20,7]))),w=n.lazy(()=>c(()=>import("./InventoryReportsPage-6h51moFw.js"),__vite__mapDeps([59,1,51,20,7,10])));class tt extends n.Component{constructor(o){super(o),this.state={hasError:!1,errorMessage:""}}static getDerivedStateFromError(o){return{hasError:!0,errorMessage:o?.message||"Unexpected error"}}render(){return this.state.hasError?e.jsx("main",{id:"main-content",style:{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f8fafc",padding:"24px",fontFamily:"system-ui, sans-serif"},children:e.jsxs("div",{style:{maxWidth:"420px",width:"100%",background:"#ffffff",borderRadius:"16px",boxShadow:"0 10px 25px rgba(0,0,0,0.08)",border:"1px solid #e2e8f0",padding:"32px",textAlign:"center"},children:[e.jsx("h1",{style:{fontSize:"20px",fontWeight:700,color:"#0f172a",marginBottom:"8px"},children:"Something went wrong"}),e.jsx("p",{style:{fontSize:"14px",color:"#475569",marginBottom:"24px"},children:this.state.errorMessage}),e.jsx("button",{type:"button",onClick:()=>window.location.reload(),style:{padding:"10px 20px",borderRadius:"8px",background:"#0F4C81",color:"#ffffff",fontWeight:600,border:"none",cursor:"pointer"},children:"Reload Application"})]})}):this.props.children}}function ne(){return e.jsx("div",{style:{width:"100%",minHeight:"240px",display:"flex",alignItems:"center",justifyContent:"center",padding:"32px",color:"#334155",fontFamily:"system-ui, sans-serif"},role:"status","aria-live":"polite",children:e.jsx("span",{children:"Loading NNIT CRM…"})})}function i({isLoggedIn:r,children:o}){return r?o:e.jsx(k,{to:"/login",replace:!0})}function rt(){const r=de(),[o,l]=n.useState(!1),[t,a]=n.useState(()=>!!Z());n.useEffect(()=>{const j=()=>{a(!!Z())};return window.addEventListener("authChange",j),window.addEventListener("storage",j),()=>{window.removeEventListener("authChange",j),window.removeEventListener("storage",j)}},[]),n.useEffect(()=>fe(),[]);const m=!t||["/login","/register","/forgot-password"].includes(r.pathname)||r.pathname.startsWith("/password-reset-confirm/");n.useEffect(()=>{l(!1)},[r.pathname]),n.useEffect(()=>{const j=r.pathname==="/"?"/login":r.pathname,h=`${window.location.origin}${j}`,f=document.querySelector('link[rel="canonical"]');f&&f.setAttribute("href",h),document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(g=>{g.setAttribute("href",h)})},[r.pathname]);const x=e.jsx(n.Suspense,{fallback:e.jsx(ne,{}),children:e.jsxs(pe,{children:[e.jsx(s,{path:"/",element:t?localStorage.getItem("user_role")==="technician"?e.jsx(k,{to:"/technician-dashboard",replace:!0}):e.jsx(k,{to:"/dashboard",replace:!0}):e.jsx(k,{to:"/login",replace:!0})}),e.jsx(s,{path:"/login",element:t?localStorage.getItem("user_role")==="technician"?e.jsx(k,{to:"/technician-dashboard",replace:!0}):e.jsx(k,{to:"/dashboard",replace:!0}):e.jsx(Ie,{})}),e.jsx(s,{path:"/register",element:e.jsx(Ne,{})}),e.jsx(s,{path:"/forgot-password",element:e.jsx(Ce,{})}),e.jsx(s,{path:"/password-reset-confirm/:uid/:token",element:e.jsx(Ae,{})}),e.jsx(s,{path:"/dashboard",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Le,{})})}),e.jsx(s,{path:"/technician-dashboard",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Ge,{})})}),e.jsx(s,{path:"/technician-work-list",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(ee,{})})}),e.jsx(s,{path:"/work-list",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(ee,{})})}),e.jsx(s,{path:"/completed-work-list",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Ke,{})})}),e.jsx(s,{path:"/reports",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(X,{})})}),e.jsx(s,{path:"/reports-analytics",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(X,{})})}),e.jsx(s,{path:"/profile",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Pe,{})})}),e.jsx(s,{path:"/accounts",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Re,{})})}),e.jsx(s,{path:"/customer",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Te,{})})}),e.jsx(s,{path:"/leads",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(ze,{})})}),e.jsx(s,{path:"/quotation",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Fe,{})})}),e.jsx(s,{path:"/invoice",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Oe,{})})}),e.jsx(s,{path:"/parking-products",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(De,{})})}),e.jsx(s,{path:"/terms-conditions",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Ve,{})})}),e.jsx(s,{path:"/amc",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Me,{})})}),e.jsx(s,{path:"/services",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(He,{})})}),e.jsx(s,{path:"/technicians",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Je,{})})}),e.jsx(s,{path:"/followup-management",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(We,{})})}),e.jsx(s,{path:"/role-access",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(qe,{})})}),e.jsx(s,{path:"/designer-send",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Ue,{})})}),e.jsx(s,{path:"/design-drawings",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Be,{})})}),e.jsx(s,{path:"/designer-queue",element:e.jsx(i,{isLoggedIn:t,children:e.jsx($e,{})})}),e.jsx(s,{path:"/templates",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Ze,{})})}),e.jsx(s,{path:"/cpaas",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Qe,{})})}),e.jsx(s,{path:"/inventory-intelligence",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Ye,{})})}),e.jsx(s,{path:"/inventory",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(te,{})})}),e.jsx(s,{path:"/inventory/dashboard",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(te,{})})}),e.jsx(s,{path:"/inventory/products",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(I,{})})}),e.jsx(s,{path:"/inventory/categories",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(I,{})})}),e.jsx(s,{path:"/inventory/sub-categories",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(I,{})})}),e.jsx(s,{path:"/inventory/brands",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(I,{})})}),e.jsx(s,{path:"/inventory/uom",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(I,{})})}),e.jsx(s,{path:"/inventory/warehouses",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(I,{})})}),e.jsx(s,{path:"/inventory/vendors",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(A,{})})}),e.jsx(s,{path:"/inventory/material-requisitions",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(A,{})})}),e.jsx(s,{path:"/inventory/purchase-orders",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(A,{})})}),e.jsx(s,{path:"/inventory/grn",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(A,{})})}),e.jsx(s,{path:"/inventory/mtn",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(L,{})})}),e.jsx(s,{path:"/inventory/delivery-challan",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(L,{})})}),e.jsx(s,{path:"/inventory/material-return",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(L,{})})}),e.jsx(s,{path:"/inventory/stock-transfer",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(L,{})})}),e.jsx(s,{path:"/inventory/stock-adjustment",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(L,{})})}),e.jsx(s,{path:"/inventory/stock-summary",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(Xe,{})})}),e.jsx(s,{path:"/inventory/stock-record",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(et,{})})}),e.jsx(s,{path:"/inventory/bom",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(re,{})})}),e.jsx(s,{path:"/inventory/bom/create",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(re,{})})}),e.jsx(s,{path:"/inventory/reports/*",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/purchase-register",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/product-purchase-history",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/product-price-history",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/vendor-purchase-history",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/product-price-comparison",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/low-stock",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"/inventory/reports/valuation",element:e.jsx(i,{isLoggedIn:t,children:e.jsx(w,{})})}),e.jsx(s,{path:"*",element:e.jsx(k,{to:t?"/dashboard":"/login",replace:!0})})]})});return m?e.jsxs("div",{style:{minHeight:"100vh",display:"flex",flexDirection:"column",background:"#f8fafc"},children:[e.jsx("a",{href:"#main-content",className:"skip-link",children:"Skip to main content"}),e.jsx("main",{id:"main-content",tabIndex:-1,style:{flex:1,width:"100%",minHeight:"100vh"},children:x})]}):e.jsx(n.Suspense,{fallback:e.jsx(ne,{}),children:e.jsx(Ee,{sidebarOpen:o,setSidebarOpen:l,children:x})})}function nt(){return e.jsx(tt,{children:e.jsx(ce,{children:e.jsx(rt,{})})})}me.createRoot(document.getElementById("root")).render(e.jsx(n.StrictMode,{children:e.jsx(nt,{})}));export{Ie as A,c as _,oe as a,ct as b,se as c,it as d,Z as g,at as h,lt as i,ot as l,D as r};
//# sourceMappingURL=index-BAAj9hk9.js.map
