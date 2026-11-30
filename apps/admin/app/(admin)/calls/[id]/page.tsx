import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, PhoneIncoming, ShieldCheck } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, StatusBadge, cn } from "@meninges/ui";
import { requireAdminSession } from "@/lib/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Call detail" };
export const dynamic = "force-dynamic";

type CallDetail = {
  id: string;
  call_id: string;
  start_time: string;
  end_time: string | null;
  duration_seconds: number | null;
  status: string;
  outcome: string | null;
  direction: string | null;
  language_name: string | null;
  summary: string | null;
  user_contact_masked: string | null;
  recording_available: boolean;
  transcript: Array<{ role: string; text: string }> | null;
  metadata: Record<string, unknown> | null;
  agents: { agent_name: string; clients: { business_name: string } | null } | null;
};

export default async function AdminCallDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireAdminSession();

  const { data: call } = await db
    .from("call_logs")
    .select(
      "id,call_id,start_time,end_time,duration_seconds,status,outcome,direction,language_name,summary,user_contact_masked,recording_available,transcript,metadata,agents(agent_name,clients(business_name))",
    )
    .eq("id", id)
    .maybeSingle<CallDetail>();
  if (!call) notFound();

  return (
    <div className="animate-fade-up">
      <Link
        href="/calls"
        className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        All calls
      </Link>

      <PageHeader
        eyebrow={call.direction ? `${call.direction} call` : "Call"}
        title={call.agents?.agent_name ?? "Call detail"}
        description={`${call.agents?.clients?.business_name ?? "Unassigned client"} · ${formatDate(call.start_time)} · ${call.user_contact_masked ?? "contact masked"}`}
        actions={<StatusBadge status={call.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Summary" action={<ShieldCheck className="size-4 text-muted-foreground" aria-hidden />} />
          <CardBody className="space-y-3 pt-4">
            <p className="rounded-[10px] bg-surface-muted px-3 py-2.5 text-[12px] leading-relaxed">
              {call.summary ?? "No summary stored for this call."}
            </p>
            {call.outcome ? (
              <p className="text-[11.5px] text-muted-foreground">
                Outcome: <span className="font-medium text-foreground">{call.outcome}</span>
              </p>
            ) : null}
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              Summaries are generated server-side from the fields Sarvam returns. No language model is
              applied, and only the masked caller number is stored.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Call record" action={<PhoneIncoming className="size-4 text-muted-foreground" aria-hidden />} />
          <CardBody className="space-y-2 pt-4 text-[11.5px]">
            {[
              ["Interaction id", call.call_id],
              ["Started", formatDate(call.start_time)],
              ["Ended", call.end_time ? formatDate(call.end_time) : "—"],
              ["Duration", call.duration_seconds ? `${call.duration_seconds}s` : "—"],
              ["Language", call.language_name ?? "—"],
              ["Recording", call.recording_available ? "Held by Sarvam" : "Not available"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-3 border-b border-border pb-1.5 last:border-0">
                <span className="text-muted-foreground">{label}</span>
                <span className="max-w-[60%] break-all text-right font-mono text-[10.5px]">{value}</span>
              </div>
            ))}
            <p className="flex items-center gap-1.5 pt-1 text-[10.5px] text-muted-foreground">
              <Clock3 className="size-3" aria-hidden />
              Times are stored in UTC and rendered in your locale.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader title="Transcript" action={<span className="text-[10.5px] text-muted-foreground">{call.transcript?.length ?? 0} turns</span>} />
        <CardBody className="pt-4">
          {!call.transcript?.length ? (
            <p className="py-2 text-[11.5px] text-muted-foreground">
              No transcript stored. Sarvam sends transcripts in the webhook and when importing with
              `include_transcript=true`.
            </p>
          ) : (
            <ol className="space-y-2.5">
              {call.transcript.map((turn, index) => (
                <li
                  key={index}
                  className={cn(
                    "max-w-[85%] rounded-[10px] px-3 py-2 text-[12px] leading-relaxed",
                    turn.role === "agent"
                      ? "bg-secondary text-secondary-foreground"
                      : "ml-auto bg-surface-muted text-foreground",
                  )}
                >
                  <span className="mb-0.5 block text-[9.5px] font-semibold uppercase tracking-[0.08em] opacity-60">
                    {turn.role === "agent" ? "Agent" : "Caller"}
                  </span>
                  {turn.text}
                </li>
              ))}
            </ol>
          )}
        </CardBody>
      </Card>

      {call.metadata ? (
        <Card className="mt-5">
          <CardHeader title="Provider metadata" />
          <CardBody className="pt-4">
            <pre className="max-h-80 overflow-auto rounded-[10px] bg-surface-muted p-3 font-mono text-[10.5px] leading-relaxed">
              {JSON.stringify(call.metadata, null, 2)}
            </pre>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
