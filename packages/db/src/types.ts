export type ProjectType =
  | "ai_agent"
  | "website"
  | "software"
  | "automation"
  | "digital_service"
  | "other";

export type ProjectStatus =
  | "offer_pending"
  | "contract_pending"
  | "awaiting_advance"
  | "in_progress"
  | "under_review"
  | "ready_for_handover"
  | "awaiting_balance"
  | "active"
  | "completed"
  | "paused"
  | "cancelled";

export type OfferStatus = "draft" | "sent" | "viewed" | "accepted" | "expired" | "cancelled";
export type ContractStatus =
  | "draft"
  | "published"
  | "viewed"
  | "awaiting_signature"
  | "partially_signed"
  | "executed"
  | "expired"
  | "cancelled";
export type PaymentStatus = "pending" | "processing" | "successful" | "failed" | "refunded" | "cancelled";
export type PaymentType = "advance" | "balance" | "recharge" | "other";
export type ClientRole = "owner" | "admin" | "member";
export type AdminRole = "super_admin" | "admin" | "viewer";

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  phone: string | null;
  notification_preferences: Record<string, boolean> | null;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  business_name: string;
  business_type: string | null;
  industry: string | null;
  website: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientMembership {
  id: string;
  client_id: string;
  user_id: string;
  role: ClientRole;
  created_at: string;
}

export interface Offer {
  id: string;
  client_id: string | null;
  invited_email: string | null;
  title: string;
  reference: string;
  description: string | null;
  scope: string | null;
  deliverables: string[] | null;
  features: string[] | null;
  exclusions: string[] | null;
  timeline: string | null;
  project_type: ProjectType;
  amount_paise: number;
  discount_paise: number;
  tax_rate_percent: number;
  tax_paise: number;
  total_paise: number;
  advance_percent: number;
  advance_paise: number;
  balance_paise: number;
  monthly_fee_paise: number | null;
  revision_rounds: number;
  additional_revision_fee_paise: number;
  contract_config: Record<string, unknown>;
  status: OfferStatus;
  expiry_date: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OfferItem {
  id: string;
  offer_id: string;
  title: string;
  description: string | null;
  amount_paise: number | null;
  sort_order: number;
}

export interface Project {
  id: string;
  client_id: string;
  offer_id: string | null;
  contract_id: string | null;
  title: string;
  description: string | null;
  type: ProjectType;
  status: ProjectStatus;
  progress: number;
  start_date: string | null;
  target_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectUpdate {
  id: string;
  project_id: string;
  content: string;
  created_by: string | null;
  visible_to_client: boolean;
  created_at: string;
}

export interface Contract {
  id: string;
  offer_id: string;
  client_id: string;
  contract_number: string;
  version: number;
  template_key: string;
  content_snapshot: ContractSnapshot;
  content_hash: string;
  status: ContractStatus;
  created_by: string | null;
  published_at: string | null;
  executed_at: string | null;
  pdf_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContractSnapshot {
  template: string;
  templateVersion: string;
  generatedAt: string;
  contractNumber: string;
  version: number;
  effectiveDate: string;
  provider: CompanyDetails;
  client: { businessName: string; authorizedName: string; email: string };
  offer: {
    reference: string;
    title: string;
    description: string;
    projectType: ProjectType;
    timeline: string;
    expiryDate: string | null;
  };
  scope: string[];
  deliverables: string[];
  exclusions: string[];
  pricing: {
    currency: "INR";
    projectAmountPaise: number;
    discountPaise: number;
    taxablePaise: number;
    taxRatePercent: number;
    taxPaise: number;
    totalPaise: number;
    advancePercent: number;
    advancePaise: number;
    balancePaise: number;
    monthlyFeePaise: number | null;
    paymentTerms: string;
  };
  revisions: {
    includedRounds: number;
    additionalRoundFeePaise: number;
    definition: string;
    submissionMethod: string;
    responseDays: number;
    outOfScope: string;
  };
  maintenance: {
    includedPeriod: string;
    supportScope: string;
    supportAvailability: string;
    usageLimits: string;
    suspension: string;
    cancellation: string;
  };
  terms: {
    acceptanceCriteria: string;
    ipTransfer: string;
    thirdParty: string;
    deliveryConditions: string;
    confidentiality: string;
    dataHandling: string;
    clientObligations: string;
    providerObligations: string;
    refundPolicy: string;
    liability: string;
    disputeResolution: string;
    governingLaw: string;
    communication: string;
    specialTerms: string;
  };
  clauses: Array<{ number: number; title: string; body: string[] }>;
}

export interface CompanyDetails {
  legalName: string;
  address: string;
  gstin: string;
  jurisdiction: string;
  supportEmail: string;
  supportPhone: string;
}

export interface ContractSignature {
  id: string;
  contract_id: string;
  signer_user_id: string | null;
  signer_name: string;
  signer_email: string;
  signer_role: "provider" | "client";
  authentication_method: string;
  consent_given: boolean;
  consent_timestamp: string | null;
  signed_at: string;
  document_hash: string;
  signature_reference: string | null;
  audit_metadata: Record<string, unknown> | null;
}

export interface ContractAuditEvent {
  id: string;
  contract_id: string;
  actor_user_id: string | null;
  event_type: string;
  metadata: Record<string, unknown> | null;
  event_hash: string;
  created_at: string;
}

export interface Payment {
  id: string;
  client_id: string;
  project_id: string | null;
  offer_id: string | null;
  subscription_id: string | null;
  payment_type: PaymentType;
  amount_paise: number;
  currency: string;
  status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  receipt: string | null;
  notes: Record<string, unknown> | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  client_id: string;
  project_id: string | null;
  sarvam_agent_id: string | null;
  deployment_id: string | null;
  agent_name: string;
  status: "provisioning" | "active" | "paused" | "expired" | "cancelled";
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  client_id: string;
  agent_id: string;
  plan_name: string | null;
  amount_paise: number;
  status: "active" | "renewal_due" | "grace_period" | "expired" | "paused" | "cancelled";
  start_date: string;
  expiry_date: string;
  renewal_period_days: number;
  created_at: string;
  updated_at: string;
}

export interface CallLog {
  id: string;
  client_id: string;
  agent_id: string;
  call_id: string;
  start_time: string;
  end_time: string | null;
  duration_seconds: number | null;
  status: "answered" | "unanswered" | "failed" | "abandoned" | "voicemail";
  outcome: string | null;
  recording_available: boolean;
  direction: "inbound" | "outbound" | null;
  language_name: string | null;
  transcript: Array<{ role: "agent" | "user"; text: string }> | null;
  summary: string | null;
  user_contact_masked: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface Notification {
  id: string;
  client_id: string;
  user_id: string | null;
  title: string;
  body: string | null;
  type: string;
  read_at: string | null;
  related_entity_type: string | null;
  related_entity_id: string | null;
  created_at: string;
}

export interface AdminUser {
  id: string;
  role: AdminRole;
  created_at: string;
}

export interface ClientContext {
  userId: string;
  email: string;
  profile: Profile | null;
  client: Client | null;
  membership: ClientMembership | null;
}
