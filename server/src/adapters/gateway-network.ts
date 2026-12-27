import type { Socket } from "node:net";
import type { OpenClawGatewayNetwork } from "@penclipai/adapter-openclaw-gateway/server";
import { isCloudManagedInstance } from "../services/cloud-instance.js";
import { readRemoteConnectionFailure } from "../services/remote-connection-failure.js";
import { HttpAdapterEndpointError, openGuardedHttpAdapterSocket } from "./http/remote-fetch.js";

export function gatewayAdapterNetwork(): OpenClawGatewayNetwork | undefined {
  if (!isCloudManagedInstance()) return undefined;
  return {
    openSocket: openGatewaySocket,
    isAddressRefusal: (error) => error instanceof HttpAdapterEndpointError && error.code === "remote_http_private_endpoint",
    isTimeout: (error) => error instanceof Error && (error as NodeJS.ErrnoException).code === "ETIMEDOUT",
  };
}

function gatewayFailure(error: unknown): Error | null {
  const reason = readRemoteConnectionFailure(error);
  if (reason === "dns_failure") return Object.assign(new Error("The gateway host name could not be resolved"), { code: "ENOTFOUND" });
  if (reason === "connection_timeout") return Object.assign(new Error("The gateway did not respond in time"), { code: "ETIMEDOUT" });
  return null;
}

async function openGatewaySocket(url: string, signal: AbortSignal): Promise<Socket> {
  const endpoint = new URL(url);
  endpoint.protocol = endpoint.protocol === "wss:" ? "https:" : "http:";
  try {
    return await openGuardedHttpAdapterSocket(endpoint, signal);
  } catch (error) {
    throw gatewayFailure(error) ?? error;
  }
}
