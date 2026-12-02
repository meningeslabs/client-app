import type { Metadata } from "next";
import { Building2, Plus, Send, Trash2 } from "lucide-react";
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  SubmitButton,
} from "@meninges/ui";
import { requireAdminSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { createClient, deleteClient, inviteClientMember } from "./actions";

export const metadata: Metadata = { title: "Clients" };
export const dynamic = "force-dynamic";

type ClientRow = { id: string; business_name: string; business_type: string | null; created_at: string };
type MemberRow = { client_id: string; user_id: string; role: string };
type ProfileRow = { id: string; full_name: string | null; email: string | null };

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    invited?: string;
    created?: string;
    notified?: string;
    deleted?: string;
  }>;
}) {
  const params = await searchParams;
  const { db: admin } = await requireAdminSession();

  const [{ data: clients }, { data: members }, { data: profiles }, { data: projects }] = await Promise.all([
    admin.from("clients").select("id,business_name,business_type,created_at").order("created_at", { ascending: false }).returns<ClientRow[]>(),
    admin.from("client_members").select("client_id,user_id,role").returns<MemberRow[]>(),
    admin.from("profiles").select("id,full_name,email").returns<ProfileRow[]>(),
    admin.from("projects").select("id,client_id").returns<Array<{ id: string; client_id: string }>>(),
  ]);

  // profiles and client_members both reference auth.users, so PostgREST cannot embed them.
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  const membersByClient = new Map<string, MemberRow[]>();
  for (const member of members ?? []) {
    if (!membersByClient.has(member.client_id)) membersByClient.set(member.client_id, []);
    membersByClient.get(member.client_id)!.push(member);
  }
  const projectCount = new Map<string, number>();
  for (const project of projects ?? []) {
    projectCount.set(project.client_id, (projectCount.get(project.client_id) ?? 0) + 1);
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Clients."
        description="Business workspaces, sign-in members and invitations."
      />

      {params.error ? <Alert tone="error" className="mb-4">{params.error}</Alert> : null}
      {params.created ? <Alert tone="success" className="mb-4">Client workspace created.</Alert> : null}
      {params.invited ? (
        <Alert tone="success" className="mb-4" title="Invitation created">
          {params.invited} will be linked to the workspace when they sign in with that email. Email
          delivery is handled by your auth/email provider configuration.
        </Alert>
      ) : null}
      {params.notified ? <Alert tone="success" className="mb-4">In-app notification sent.</Alert> : null}
      {params.deleted ? <Alert tone="success" className="mb-4">Client removed.</Alert> : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          {!clients?.length ? (
            <EmptyState
              icon={<Building2 className="size-5" aria-hidden />}
              title="No clients yet"
              description="Create the first client workspace to start issuing offers."
            />
          ) : (
            clients.map((client) => {
              const clientMembers = membersByClient.get(client.id) ?? [];
              return (
                <Card key={client.id}>
                  <CardBody className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-[14px] font-semibold">{client.business_name}</h2>
                        <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                          {client.business_type?.replaceAll("_", " ") ?? "Category not set"} · Created {formatDate(client.created_at)} ·{" "}
                          {projectCount.get(client.id) ?? 0} project(s)
                        </p>
                      </div>
                      <span className="font-mono text-[9.5px] text-muted-foreground">{client.id.slice(0, 8)}</span>
                    </div>

                    <div className="mt-3 border-t border-border pt-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Members</p>
                      {clientMembers.length ? (
                        <ul className="mt-1.5 space-y-1">
                          {clientMembers.map((member, index) => {
                            const profile = profileById.get(member.user_id);
                            return (
                            <li key={index} className="flex items-center justify-between gap-2 text-[11.5px]">
                              <span>{profile?.full_name ?? "Unnamed member"} · {profile?.email ?? ""}</span>
                              <span className="capitalize text-muted-foreground">{member.role}</span>
                            </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="mt-1.5 text-[11px] text-muted-foreground">No sign-in member linked yet. Invite an email below.</p>
                      )}
                    </div>

                    <form action={inviteClientMember} className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row">
                      <input type="hidden" name="clientId" value={client.id} />
                      <input
                        type="email"
                        name="email"
                        required
                        placeholder="client@business.com"
                        className="h-9 flex-1 rounded-[8px] border border-input bg-surface px-3 text-[12px] focus:border-primary focus:outline-none"
                        aria-label={`Invite email for ${client.business_name}`}
                      />
                      <SubmitButton variant="outline" size="sm" pendingLabel="Inviting">
                        <Send className="size-3.5" aria-hidden />
                        Invite
                      </SubmitButton>
                    </form>

                    <details className="mt-3 border-t border-border pt-3">
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-error">
                        <Trash2 className="size-3.5" aria-hidden />
                        Remove client
                      </summary>
                      <form
                        action={deleteClient}
                        className="mt-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <input type="hidden" name="clientId" value={client.id} />
                        <p className="max-w-[34ch] text-[11px] leading-relaxed text-muted-foreground">
                          Removes {client.business_name} and its projects, payments and calls. Cannot
                          be undone.
                        </p>
                        <SubmitButton variant="danger" size="sm" pendingLabel="Removing">
                          Remove
                        </SubmitButton>
                      </form>
                    </details>

                    <form action="/clients" className="hidden">
                      <input type="hidden" name="clientId" value={client.id} />
                    </form>
                  </CardBody>
                </Card>
              );
            })
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Create client" />
            <CardBody className="pt-4">
              <form action={createClient} className="space-y-3">
                <Field label="Business name" htmlFor="businessName">
                  <Input id="businessName" name="businessName" required placeholder="Business or practice name" />
                </Field>
                <Field label="Category" htmlFor="businessType">
                  <Select id="businessType" name="businessType" defaultValue="">
                    <option value="">Select a category</option>
                    <option value="agency">Agency</option>
                    <option value="healthcare">Healthcare</option>
                    <option value="real_estate">Real estate</option>
                    <option value="architecture">Architecture / interiors</option>
                    <option value="hospitality">Hospitality</option>
                    <option value="manufacturing">Manufacturing</option>
                    <option value="professional_services">Professional services</option>
                    <option value="other">Other</option>
                  </Select>
                </Field>
                <SubmitButton size="sm" className="w-full" pendingLabel="Creating workspace">
                  <Plus className="size-3.5" aria-hidden />
                  Create workspace
                </SubmitButton>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Admin portal boundary" />
            <CardBody className="space-y-2 pt-4 text-[11px] leading-relaxed text-muted-foreground">
              <p>Admin routes require an admin_users record, checked on every server request. Frontend hiding is never treated as authorization.</p>
              <p>Client records, offers and contracts use row-level security for client users; the admin app queries with the service role only after this check.</p>
              <p>Invitations are linked automatically during client onboarding when the email matches.</p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
