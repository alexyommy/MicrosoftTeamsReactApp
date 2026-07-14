/**
 * Dataverse data layer.
 *
 * Dataverse exposes an OData v4 REST endpoint called the Web API at
 *   {environmentUrl}/api/data/v9.2/{entitySetName}
 * (e.g. https://yourorg.crm.dynamics.com/api/data/v9.2/accounts).
 *
 * Note: despite what some older guides say, Dataverse business data is NOT
 * queried through Microsoft Graph — Graph covers M365 data (users, mail,
 * files). Dataverse has its own Web API, authenticated with an Entra ID
 * token whose audience is the environment URL.
 *
 * The POC ships two interchangeable implementations:
 *  - MockDataverseClient: in-memory sample rows, zero setup, default.
 *  - WebApiDataverseClient: real HTTP calls, needs an environment URL and a
 *    bearer token (see src/auth/getToken.ts for how to get one).
 */

export interface Account {
  accountid: string;
  name: string;
  telephone1?: string;
  emailaddress1?: string;
  createdon?: string;
}

export interface DataverseClient {
  readonly label: string;
  listAccounts(): Promise<Account[]>;
  createAccount(input: Pick<Account, "name" | "telephone1" | "emailaddress1">): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* Mock implementation                                                 */
/* ------------------------------------------------------------------ */

const seed: Account[] = [
  {
    accountid: "a1",
    name: "Contoso Ltd",
    telephone1: "555-0100",
    emailaddress1: "info@contoso.com",
    createdon: "2026-01-12T09:30:00Z",
  },
  {
    accountid: "a2",
    name: "Fabrikam Inc",
    telephone1: "555-0142",
    emailaddress1: "hello@fabrikam.com",
    createdon: "2026-03-02T14:05:00Z",
  },
  {
    accountid: "a3",
    name: "Adventure Works",
    telephone1: "555-0177",
    emailaddress1: "sales@adventure-works.com",
    createdon: "2026-05-21T11:47:00Z",
  },
];

export class MockDataverseClient implements DataverseClient {
  readonly label = "Mock data (in-memory)";
  private rows: Account[] = [...seed];

  async listAccounts(): Promise<Account[]> {
    // Simulate network latency so loading states are visible.
    await new Promise((r) => setTimeout(r, 400));
    return [...this.rows];
  }

  async createAccount(input: Pick<Account, "name" | "telephone1" | "emailaddress1">): Promise<void> {
    await new Promise((r) => setTimeout(r, 400));
    this.rows.unshift({
      accountid: crypto.randomUUID(),
      createdon: new Date().toISOString(),
      ...input,
    });
  }
}

/* ------------------------------------------------------------------ */
/* Real Web API implementation                                         */
/* ------------------------------------------------------------------ */

export class WebApiDataverseClient implements DataverseClient {
  readonly label: string;

  constructor(
    private environmentUrl: string,
    private getToken: () => Promise<string>
  ) {
    this.label = `Dataverse Web API (${environmentUrl})`;
  }

  private async request(path: string, init?: RequestInit): Promise<Response> {
    const token = await this.getToken();
    const res = await fetch(`${this.environmentUrl}/api/data/v9.2/${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "OData-MaxVersion": "4.0",
        "OData-Version": "4.0",
        ...init?.headers,
      },
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Dataverse ${res.status} ${res.statusText}: ${body.slice(0, 300)}`);
    }
    return res;
  }

  async listAccounts(): Promise<Account[]> {
    const res = await this.request(
      "accounts?$select=name,telephone1,emailaddress1,createdon&$orderby=createdon desc&$top=25"
    );
    const json = (await res.json()) as { value: Account[] };
    return json.value;
  }

  async createAccount(input: Pick<Account, "name" | "telephone1" | "emailaddress1">): Promise<void> {
    await this.request("accounts", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }
}
