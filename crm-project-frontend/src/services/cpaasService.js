import api from "../utils/axios";

const BASE = "/api/cpaas";

export const cpaasService = {
  // Click-to-Call Config (default CLI, agent numbers, credentials & mock mode)
  getConfig: () => api.get(`${BASE}/config/`).then((r) => r.data),
  updateConfig: (data) => api.patch(`${BASE}/config/`, data).then((r) => r.data),

  // CTC API (Click-to-Call)
  initiateCall: (payload) => api.post(`${BASE}/ctc/initiate-call/`, payload).then((r) => r.data),
  uploadHoldMusic: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return api
      .post(`${BASE}/ctc/hold-music-upload/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  holdOrResumeCall: (payload) =>
    api.post(`${BASE}/ctc/hold-or-resume/`, payload).then((r) => r.data),
  conferenceCall: (payload) =>
    api.post(`${BASE}/ctc/call-conference/`, payload).then((r) => r.data),
  disconnectCall: (payload) =>
    api.post(`${BASE}/ctc/call-disconnection/`, payload).then((r) => r.data),
  getCallLogs: (params = {}) =>
    api.get(`${BASE}/ctc/logs/`, { params }).then((r) => r.data),

  // VMN Outbound Call Patching & Route Lookup
  prepareRoute: (payload) =>
    api.post(`${BASE}/route/prepare/`, payload).then((r) => r.data),
  getRouteStatus: (routeId) =>
    api.get(`${BASE}/route/status/${routeId}/`).then((r) => r.data),
  getRouteLogs: (params = {}) =>
    api.get(`${BASE}/route/logs/`, { params }).then((r) => r.data),
};

export default cpaasService;
