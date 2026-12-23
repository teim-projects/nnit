import api from "../utils/axios";

const BASE = "/api/cpaas";

export const cpaasService = {
  // Configuration & Auth
  getConfig: () => api.get(`${BASE}/config/`).then((r) => r.data),
  updateConfig: (data) => api.patch(`${BASE}/config/`, data).then((r) => r.data),
  testAuth: (service, payload = {}) =>
    api.post(`${BASE}/auth/${service}/`, payload).then((r) => r.data),

  // 1. CTC API (Click-to-Call)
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

  // 2. OBD Campaign API With Flow
  createFlowCampaign: (payload) =>
    api.post(`${BASE}/obd/create-campaign/`, payload).then((r) => r.data),
  getSampleBaseHeads: (payload) =>
    api.post(`${BASE}/obd/sample-base-heads/`, payload).then((r) => r.data),
  uploadCampaignBase: (campaignid, file) => {
    const fd = new FormData();
    fd.append("campaignid", campaignid);
    fd.append("file", file);
    return api
      .post(`${BASE}/obd/campaign-base-load/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  getActiveDniList: (payload) =>
    api.post(`${BASE}/obd/active-dni-list/`, payload).then((r) => r.data),
  getCampaignStatus: (payload) =>
    api.post(`${BASE}/obd/campaign-status/`, payload).then((r) => r.data),
  ingestStaticData: (payload) =>
    api.post(`${BASE}/obd/static-data-ingestion/`, payload).then((r) => r.data),
  ingestStaticEncrypted: (payload) =>
    api.post(`${BASE}/obd/static-base-encrypted/`, payload).then((r) => r.data),
  modifyCampaign: (payload) =>
    api.post(`${BASE}/obd/modify-campaign/`, payload).then((r) => r.data),

  // 3. OBD Campaign API Without Flow
  createObdCampaignWithoutFlow: (payload) =>
    api.post(`${BASE}/obd/create-obd-campaign/`, payload).then((r) => r.data),
  uploadDynamicVoice: (formData) =>
    api
      .post(`${BASE}/obd/voice-upload-dynamic/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  uploadApiCampaignBase: (campaign_ID, dni, file) => {
    const fd = new FormData();
    fd.append("campaign_ID", campaign_ID);
    if (dni) fd.append("dni", dni);
    fd.append("file", file);
    return api
      .post(`${BASE}/obd/api-campaign-base-load/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  ingestDynamicData: (payload) =>
    api.post(`${BASE}/obd/dynamic-data-ingestion/`, payload).then((r) => r.data),
  ingestDynamicEncrypted: (payload) =>
    api.post(`${BASE}/obd/dynamic-base-encrypted/`, payload).then((r) => r.data),
  ingestInstantObdData: (payload) =>
    api.post(`${BASE}/obd/instant-data-ingestion/`, payload).then((r) => r.data),
  startOrStopCampaign: (payload) =>
    api.post(`${BASE}/obd/start-or-stop/`, payload).then((r) => r.data),
  getCampaigns: (params = {}) =>
    api.get(`${BASE}/obd/campaigns/`, { params }).then((r) => r.data),

  // 4. Schema API
  getSchemaData: (payload) =>
    api.post(`${BASE}/schema/data/`, payload).then((r) => r.data),
  loadSchemaVariables: (payload) =>
    api.post(`${BASE}/schema/load-variables/`, payload).then((r) => r.data),

  // 5. Pull Report API
  pullReport: (payload) =>
    api.post(`${BASE}/reports/pull/`, payload).then((r) => r.data),
  pullReportByTimestamp: (payload) =>
    api.post(`${BASE}/reports/pull-by-timestamp/`, payload).then((r) => r.data),

  // 6. Streaming API
  startStreaming: (payload) =>
    api.post(`${BASE}/streaming/start/`, payload).then((r) => r.data),
  stopStreaming: (payload) =>
    api.post(`${BASE}/streaming/stop/`, payload).then((r) => r.data),
  setC2cStreamingSettings: (payload) =>
    api.post(`${BASE}/streaming/c2c-settings/`, payload).then((r) => r.data),
  controlC2cStreaming: (payload) =>
    api.post(`${BASE}/streaming/c2c-control/`, payload).then((r) => r.data),

  // Logs & Webhooks
  getApiLogs: (params = {}) =>
    api.get(`${BASE}/logs/`, { params }).then((r) => r.data),
  getWebhookEvents: (params = {}) =>
    api.get(`${BASE}/webhooks/events/`, { params }).then((r) => r.data),
};

export default cpaasService;
