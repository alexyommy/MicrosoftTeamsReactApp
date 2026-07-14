import { authentication } from "@microsoft/teams-js";

/**
 * Acquires an SSO token from Teams for the signed-in user.
 *
 * IMPORTANT for the real (non-mock) Dataverse path: the token Teams hands
 * back is scoped to YOUR app registration (audience api://.../<client-id>),
 * not to Dataverse. Browsers cannot silently get a Dataverse-audience token
 * from inside the Teams iframe, so production apps exchange this token
 * server-side via the On-Behalf-Of (OBO) flow for a token with scope
 * `https://yourorg.crm.dynamics.com/.default`, then call the Dataverse Web
 * API with that.
 *
 * For this POC you can also paste a Dataverse bearer token obtained from
 * `az account get-access-token --resource https://yourorg.crm.dynamics.com`
 * into the UI to exercise the real API without standing up a server.
 */
export async function getTeamsSsoToken(): Promise<string> {
  return authentication.getAuthToken();
}
