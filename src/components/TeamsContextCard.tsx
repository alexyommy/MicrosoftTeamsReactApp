import { app } from "@microsoft/teams-js";
import {
  Card,
  CardHeader,
  Body1,
  Caption1,
  makeStyles,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "8px 24px",
    padding: "0 12px 12px",
  },
});

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <Caption1 block>{label}</Caption1>
      <Body1>{value || "—"}</Body1>
    </div>
  );
}

export function TeamsContextCard({
  inTeams,
  context,
}: {
  inTeams: boolean;
  context?: app.Context;
}) {
  const styles = useStyles();
  return (
    <Card>
      <CardHeader
        header={<Body1><b>Teams context</b></Body1>}
        description={
          <Caption1>
            {inTeams
              ? "Provided by the Teams host via the Teams JS SDK"
              : "Not inside Teams — open this app as a Teams tab to see live context"}
          </Caption1>
        }
      />
      <div className={styles.grid}>
        <Field label="User" value={context?.user?.userPrincipalName} />
        <Field label="Tenant ID" value={context?.user?.tenant?.id} />
        <Field label="Theme" value={context?.app.theme} />
        <Field label="Host client" value={context?.app.host.clientType} />
        <Field label="Locale" value={context?.app.locale} />
        <Field label="Team" value={context?.team?.displayName} />
      </div>
    </Card>
  );
}
