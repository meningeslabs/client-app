import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FolderKanban } from "lucide-react";
import {
  EmptyState,
  PageHeader,
  Progress,
  StatusBadge,
  buttonStyles,
  cn,
  projectTypeMeta,
} from "@meninges/ui";
import { getSupabaseServer } from "@meninges/db/server";
import type { Project, ProjectStatus } from "@meninges/db";
import { requireWorkspace } from "@/lib/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Projects" };
export const dynamic = "force-dynamic";

const filters: Array<{ key: string; label: string; statuses?: ProjectStatus[] }> = [
  { key: "all", label: "All" },
  { key: "in_progress", label: "In progress", statuses: ["contract_pending", "awaiting_advance", "in_progress", "under_review", "ready_for_handover", "awaiting_balance"] },
  { key: "active", label: "Active", statuses: ["active"] },
  { key: "completed", label: "Completed", statuses: ["completed"] },
  { key: "paused", label: "Paused", statuses: ["paused"] },
];

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const activeFilter = filters.find((filter) => filter.key === params.status) ?? filters[0]!;
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  let query = supabase
    .from("projects")
    .select("*")
    .eq("client_id", workspace.client.id)
    .order("updated_at", { ascending: false });
  if (activeFilter.statuses) query = query.in("status", activeFilter.statuses);

  const { data: projects, error } = await query.returns<Project[]>();
  if (error) throw new Error("Unable to load projects");
  const rows = projects ?? [];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Your Projects."
        description="Everything Meninges Labs is building and managing for you."
      />

      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1 scrollbar-slim" role="tablist" aria-label="Filter projects">
        {filters.map((filter) => {
          const active = filter.key === activeFilter.key;
          return (
            <Link
              key={filter.key}
              href={filter.key === "all" ? "/projects" : `/projects?status=${filter.key}`}
              role="tab"
              aria-selected={active}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                active
                  ? "border-secondary bg-secondary text-secondary-foreground"
                  : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-5" aria-hidden />}
          title={activeFilter.key === "all" ? "No projects yet" : `No ${activeFilter.label.toLowerCase()} projects`}
          description={
            activeFilter.key === "all"
              ? "Once an offer is accepted and the advance payment is verified, your project workspace appears here."
              : "Try a different filter, or view all projects."
          }
          action={
            activeFilter.key === "all" ? (
              <Link href="/offers" className={buttonStyles({ variant: "outline", size: "sm" })}>
                Review offers
              </Link>
            ) : (
              <Link href="/projects" className={buttonStyles({ variant: "outline", size: "sm" })}>
                View all projects
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {rows.map((project, index) => {
            const meta = projectTypeMeta[project.type] ?? projectTypeMeta.other!!;
            const Icon = meta.icon;
            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group relative overflow-hidden rounded-[16px] border border-border bg-surface p-5 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift animate-fade-up"
                style={{ animationDelay: `${Math.min(index * 40, 200)}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-11 items-center justify-center rounded-[12px] border border-border bg-surface-muted text-secondary transition-colors group-hover:border-primary/20 group-hover:bg-primary-soft group-hover:text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <StatusBadge status={project.status} />
                </div>
                <h2 className="mt-4 text-[17px] leading-snug">{project.title}</h2>
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  {meta.label} · Created {formatDate(project.created_at)}
                </p>
                {project.description ? (
                  <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                ) : null}
                <div className="mt-4 flex items-center gap-3">
                  <Progress value={project.progress} className="flex-1" />
                  <span className="font-mono text-[10.5px] text-muted-foreground">{project.progress}%</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <p className="text-[10.5px] text-muted-foreground">Updated {formatDate(project.updated_at)}</p>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
                    Open <ArrowUpRight className="size-3.5" aria-hidden />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
