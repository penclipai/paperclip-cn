import type { MicrosoftTeamsToolCapabilities } from "@penclipai/shared";
import { api } from "./client";

const root = (companyId: string, endpointId: string) =>
  `/companies/${companyId}/microsoft-teams/endpoints/${endpointId}`;

export const microsoftTeamsToolsApi = {
  capabilities: (companyId: string, endpointId: string) =>
    api.get<MicrosoftTeamsToolCapabilities>(
      `${root(companyId, endpointId)}/capabilities`,
    ),
};
