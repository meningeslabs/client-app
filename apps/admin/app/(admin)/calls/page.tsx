import type { Metadata } from "next";
import Link from "next/link";
import { PhoneCall, PlugZap, RefreshCw, Upload } from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  SubmitButton,
} from "@meninges/ui";
import { requireAdminSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import {
  getAdminAgents,
  getCallAnalytics,
  getRecentCalls,
  isSarvamConfigured,
  type AdminAgent,
  type AdminCall,
} from "@/lib/sarvam-admin";
import { importCalls, mapAgent, syncAgents } from "./actions";

export const metadata: Metadata = { title: "Calls" };
export const dynamic = "force-dynamic";

function formatDuration(seconds: number | null) {
  if (!seconds) return "—";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes ? `${minutes}m ${rest}s` : `${rest}s`;
}

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function MappingForm({
  agent,
  clients,
  projects,
}: {
  agent?: AdminAgent;
  clients: Array<{ id: string; business_name: string }>;
  projects: Array<{ id: string; client_id: string; title: string }>;
}) {
  return (
    <form action={mapAgent} className="space-y-3">
      {agent ? <input type="hidden" name="agentId" value={agent.id} /> : null}
      <Field label="Client" htmlFor={`client-${agent?.id ?? "new"}`}>
        <Select id={`client-${agent?.id ?? "new"}`} name="clientId" required defaultValue={agent?.client_id ?? ""}>
          <option value="">Select a client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.business_name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Project (optional)" htmlFor={`project-${agent?.id ?? "new"}`}>
        <Select id={`project-${agent?.id ?? "new"}`} name="projectId" defaultValue={agent?.project_id ?? ""}>
          <option value="">No project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Agent name" htmlFor={`name-${agent?.id ?? "new"}`}>
        <Input id={`name-${agent?.id ?? "new"}`} name="agentName" required defaultValue={agent?.agent_name ?? ""} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Sarvam app id" htmlFor={`app-${agent?.id ?? "new"}`}>
          <Input
            id={`app-${agent?.id ?? "new"}`}
            name="appId"
            defaultValue={agent?.sarvam_agent_id ?? ""}
            placeholder="Conversatio-…"
            className="font-mono text-[11px]"
          />
        </Field>
        <Field label="Deployment id" htmlFor={`deployment-${agent?.id ?? "new"}`}>
          <Input
            id={`deployment-${agent?.id ?? "new"}`}
            name="deploymentId"
            defaultValue={agent?.deployment_id ?? ""}
            placeholder="Optional fallback"
            className="font-mono text-[11px]"
          />
        </Field>
      </div>
      <SubmitButton variant="outline" size="sm" className="w-full" pendingLabel="Saving mapping">
        {agent ? "Update mapping" : "Create mapping"}
      </SubmitButton>
    </form>
  );
}

export default async function AdminCallsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { db } = await requireAdminSession();

  const [analytics, agents, calls, clientsResult, projectsResult] = await Promise.all([
    getCallAnalytics(db, 30),
    getAdminAgents(db),
    getRecentCalls(db, 50),
    db.from("clients").select("id,business_name").order("business_name"),
    db.from("projects").select("id,client_id,title").order("title"),
  ]);

  const clients = (clientsResult.data ?? []) as Array<{ id: string; business_name: string }>;
  const projects = (projectsResult.data ?? []) as Array<{ id: string; client_id: string; title: string }>;
  const agentNames = new Map(agents.map((agent) => [agent.id, agent.agent_name]));
  const clientNames = new Map(clients.map((client) => [client.id, client.business_name]));
  const configured = isSarvamConfigured();

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Voice agents"
        title="Calls."
        description="Sarvam call ingest, agent mapping and call analytics. Webhook data is signed, de-duplicated and stored in Supabase."
        actions={
          <form action={syncAgents}>
            <SubmitButton size="sm" disabled={!configured} pendingLabel="Syncing">
              <RefreshCw className="size-3.5" aria-hidden />
              Sync agents
            </SubmitButton>
          </form>
        }
      />

      {params.error ? <Alert tone="error" className="mb-4">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="success" className="mb-4">{params.ok}</Alert> : null}
      {!configured ? (
        <Alert tone="warning" className="mb-4" title="Sarvam is not configured">
          Set `SARVAM_API_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID` and `SARVAM_WEBHOOK_SECRET` in the
          admin deployment. Webhook deliveries will be rejected until the signing secret is set.
        </Alert>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Calls · 30 days", value: analytics.totalCalls },
          { label: "Answer rate", value: percent(analytics.answerRate) },
          { label: "Talk time", value: `${analytics.totalMinutes} min` },
          { label: "Mapped agents", value: agents.filter((agent) => agent.sarvam_agent_id).length },
        ].map((stat) => (
          <div key={stat.label} className="rounded-[14px] border border-border bg-surface p-4 shadow-card">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{stat.label}</p>
            <p className="mt-2.5 font-display text-[26px] leading-none">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Recent calls"
            action={<span className="text-[10.5px] text-muted-foreground">Newest 50</span>}
          />
          <CardBody className="pt-3">
            {calls.length === 0 ? (
              <EmptyState
                compact
                icon={<PhoneCall className="size-5" aria-hidden />}
                title="No calls recorded"
                description="Calls appear here after Sarvam delivers a signed webhook or you import an agent's interactions."
              />
            ) : (
              <ul className="divide-y divide-border">
                {calls.map((call: AdminCall) => (
                  <li key={call.id}>
                    <Link
                      href={`/calls/${call.id}`}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 transition-colors hover:bg-surface-muted"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium">
                          {agentNames.get(call.agent_id) ?? "Agent"} ·{" "}
                          {clientNames.get(call.client_id) ?? "Client"}
                        </p>
                        <p className="truncate text-[10.5px] text-muted-foreground">
                          {formatDate(call.start_time)} · {call.user_contact_masked ?? "Contact masked"} ·{" "}
                          {formatDuration(call.duration_seconds)}
                          {call.language_name ? ` · ${call.language_name}` : ""}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">{call.direction ?? ""}</span>
                      <StatusBadge status={call.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Agents" action={<Badge tone="neutral">{agents.length}</Badge>} />
            <CardBody className="space-y-2 pt-3">
              {agents.length === 0 ? (
                <p className="py-3 text-[11.5px] text-muted-foreground">
                  No agents yet. Create the client/project mapping first, then sync Sarvam deployments.
                </p>
              ) : (
                agents.map((agent) => (
                  <div key={agent.id} className="rounded-[10px] border border-border px-3 py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium">{agent.agent_name}</p>
                        <p className="truncate text-[10.5px] text-muted-foreground">
                          {agent.clients?.business_name ?? "Unassigned"} ·{" "}
                          <span className="font-mono">{agent.sarvam_agent_id ?? "no Sarvam id"}</span>
                        </p>
                      </div>
                      <StatusBadge status={agent.status} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <form action={importCalls} className="flex items-center gap-1.5">
                        <input type="hidden" name="agentId" value={agent.id} />
                        <select
                          name="days"
                          defaultValue="7"
                          aria-label={`Import range for ${agent.agent_name}`}
                          className="h-8 rounded-[7px] border border-input bg-surface px-1.5 text-[11px]"
                        >
                          <option value="7">7 days</option>
                          <option value="30">30 days</option>
                          <option value="90">90 days</option>
                        </select>
                        <SubmitButton
                          variant="outline"
                          size="sm"
                          disabled={!configured || !agent.sarvam_agent_id}
                          pendingLabel="Importing"
                        >
                          <Upload className="size-3" aria-hidden />
                          Import
                        </SubmitButton>
                      </form>
                      <details className="w-full">
                        <summary className="cursor-pointer text-[10.5px] font-medium text-muted-foreground hover:text-foreground">
                          Edit mapping
                        </summary>
                        <div className="mt-2">
                          <MappingForm agent={agent} clients={clients} projects={projects} />
                        </div>
                      </details>
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Map a new agent" action={<PlugZap className="size-4 text-muted-foreground" aria-hidden />} />
            <CardBody className="pt-4">
              <MappingForm clients={clients} projects={projects} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
