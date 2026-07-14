import { useMemo, useState } from "react";
import {
  FluentProvider,
  Title2,
  Body1,
  Badge,
  Card,
  CardHeader,
  Spinner,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { useTeams } from "./hooks/useTeams";
import { TeamsContextCard } from "./components/TeamsContextCard";
import { AccountsPanel } from "./components/AccountsPanel";
import {
  DataverseClient,
  MockDataverseClient,
  WebApiDataverseClient,
} from "./services/dataverse";
import { getTeamsSsoToken } from "./auth/getToken";

const useStyles = makeStyles({
  page: {
    minHeight: "100vh",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
});

const useMock = (import.meta.env.VITE_USE_MOCK_DATAVERSE ?? "true") !== "false";
const dataverseUrl: string = import.meta.env.VITE_DATAVERSE_URL ?? "";

export default function App() {
  const styles = useStyles();
  const { inTeams, ready, context, theme } = useTeams();
  // Optional manually-pasted Dataverse token for testing the real Web API
  // without a token-exchange server (see README).
  const [manualToken, setManualToken] = useState("");

  const client: DataverseClient = useMemo(() => {
    if (useMock || !dataverseUrl) return new MockDataverseClient();
    return new WebApiDataverseClient(dataverseUrl, async () =>
      manualToken || getTeamsSsoToken()
    );
  }, [manualToken]);

  return (
    <FluentProvider theme={theme}>
      <div className={styles.page}>
        <div className={styles.header}>
          <Title2>Teams + Dataverse POC</Title2>
          {!ready ? (
            <Spinner size="tiny" />
          ) : inTeams ? (
            <Badge appearance="filled" color="brand">Running inside Teams</Badge>
          ) : (
            <Badge appearance="filled" color="warning">Browser dev mode</Badge>
          )}
          <Badge appearance="outline">{client.label}</Badge>
        </div>

        <TeamsContextCard inTeams={inTeams} context={context} />

        <AccountsPanel
          client={client}
          showTokenInput={!useMock && !!dataverseUrl}
          onTokenChange={setManualToken}
        />

        <Card appearance="subtle">
          <CardHeader
            header={<Body1><b>How this works</b></Body1>}
            description={
              <Body1>
                The Teams JS SDK initializes on load and shares the host context
                (user, tenant, theme) with this React app running in the Teams
                iframe. The accounts list goes through a swappable Dataverse
                client — mock data by default, or the real Dataverse Web API
                once you set VITE_USE_MOCK_DATAVERSE=false and configure your
                environment URL. See the README for the full setup.
              </Body1>
            }
          />
        </Card>
      </div>
    </FluentProvider>
  );
}
