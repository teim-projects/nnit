// src/utils/webmcp.js

function getModelContext() {
  if (typeof document !== "undefined" && document.modelContext) {
    return document.modelContext;
  }
  if (typeof navigator !== "undefined" && navigator.modelContext) {
    return navigator.modelContext;
  }
  return null;
}

/**
 * Safely register a WebMCP tool with either document.modelContext or navigator.modelContext.
 * Returns a cleanup function that unregisters the tool on unmount.
 */
export function registerWebMcpTool(toolDefinition) {
  const mc = getModelContext();
  if (!mc || typeof mc.registerTool !== "function") {
    return () => {};
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;

  try {
    const registrationPayload = {
      name: toolDefinition.name,
      description: toolDefinition.description,
      inputSchema: toolDefinition.inputSchema,
      annotations: toolDefinition.annotations,
      execute: toolDefinition.execute,
    };

    if (controller) {
      mc.registerTool(registrationPayload, { signal: controller.signal });
    } else {
      mc.registerTool(registrationPayload);
    }
  } catch {
    // Ignore registration errors on unsupported or duplicate tool contexts
  }

  return () => {
    try {
      if (controller) {
        controller.abort();
      } else if (typeof mc.unregisterTool === "function") {
        mc.unregisterTool(toolDefinition.name);
      }
    } catch {
      // Ignore cleanup errors
    }
  };
}

/**
 * Register global navigation / status tools available across the portal.
 */
export function registerGlobalWebMcpTools() {
  return registerWebMcpTool({
    name: "nnit_get_portal_status",
    description: "Returns the current NNIT Car Parking CRM route, authentication status, and available public actions.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
    },
    execute: async () => {
      const isLoggedIn = Boolean(localStorage.getItem("access"));
      return JSON.stringify({
        application: "NNIT Car Parking Systems CRM",
        pathname: window.location.pathname,
        authenticated: isLoggedIn,
        role: isLoggedIn ? localStorage.getItem("user_role") || "staff" : null,
      });
    },
  });
}
