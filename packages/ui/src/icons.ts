import {
  Bot,
  Braces,
  Globe,
  Layers,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export const projectTypeMeta: Record<
  string,
  { label: string; icon: LucideIcon; blurb: string }
> = {
  ai_agent: { label: "AI Agent", icon: Bot, blurb: "Voice & assistant systems" },
  website: { label: "Website", icon: Globe, blurb: "Digital presence" },
  software: { label: "Software", icon: Braces, blurb: "Custom applications" },
  automation: { label: "Automation", icon: Workflow, blurb: "Operational workflows" },
  digital_service: { label: "Digital Service", icon: Sparkles, blurb: "Managed digital work" },
  other: { label: "Other", icon: Layers, blurb: "Custom engagement" },
};

export function projectTypeLabel(type: string) {
  return projectTypeMeta[type]?.label ?? "Project";
}
