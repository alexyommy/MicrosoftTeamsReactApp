import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  Body1,
  Caption1,
  Button,
  Input,
  Field,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  MessageBar,
  MessageBarBody,
  makeStyles,
} from "@fluentui/react-components";
import { Account, DataverseClient } from "../services/dataverse";

const useStyles = makeStyles({
  body: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    padding: "0 12px 12px",
  },
  form: {
    display: "flex",
    gap: "8px",
    alignItems: "flex-end",
    flexWrap: "wrap",
  },
});

export function AccountsPanel({
  client,
  showTokenInput,
  onTokenChange,
}: {
  client: DataverseClient;
  showTokenInput: boolean;
  onTokenChange: (token: string) => void;
}) {
  const styles = useStyles();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setAccounts(await client.listAccounts());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setError(undefined);
    try {
      await client.createAccount({
        name: name.trim(),
        telephone1: phone.trim() || undefined,
        emailaddress1: email.trim() || undefined,
      });
      setName("");
      setPhone("");
      setEmail("");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader
        header={<Body1><b>Accounts</b></Body1>}
        description={<Caption1>Read and create rows in the Dataverse `account` table</Caption1>}
        action={
          <Button size="small" onClick={() => void refresh()} disabled={loading}>
            Refresh
          </Button>
        }
      />
      <div className={styles.body}>
        {showTokenInput && (
          <Field
            label="Dataverse bearer token (optional — for testing without an OBO server)"
            hint="az account get-access-token --resource https://yourorg.crm.dynamics.com --query accessToken -o tsv"
          >
            <Input
              type="password"
              placeholder="Paste token…"
              onChange={(_, d) => onTokenChange(d.value)}
            />
          </Field>
        )}

        {error && (
          <MessageBar intent="error">
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        )}

        {loading ? (
          <Spinner label="Loading accounts…" />
        ) : (
          <Table size="small" aria-label="Accounts">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Phone</TableHeaderCell>
                <TableHeaderCell>Email</TableHeaderCell>
                <TableHeaderCell>Created</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((a) => (
                <TableRow key={a.accountid}>
                  <TableCell>{a.name}</TableCell>
                  <TableCell>{a.telephone1 ?? "—"}</TableCell>
                  <TableCell>{a.emailaddress1 ?? "—"}</TableCell>
                  <TableCell>
                    {a.createdon ? new Date(a.createdon).toLocaleDateString() : "—"}
                  </TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>No accounts found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}

        <div className={styles.form}>
          <Field label="Account name" required>
            <Input value={name} onChange={(_, d) => setName(d.value)} placeholder="Northwind Traders" />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(_, d) => setPhone(d.value)} placeholder="555-0123" />
          </Field>
          <Field label="Email">
            <Input value={email} onChange={(_, d) => setEmail(d.value)} placeholder="info@northwind.com" />
          </Field>
          <Button appearance="primary" onClick={() => void create()} disabled={saving || !name.trim()}>
            {saving ? "Creating…" : "Create account"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
