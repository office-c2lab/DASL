import { ShieldCheck, ListChecks, LayoutDashboard, FileText } from 'lucide-react';

const icons = {
  quality: ShieldCheck,
  execution: ListChecks,
  dashboard: LayoutDashboard,
  report: FileText,
};
export default function SubmissionArtifactIcon({ section, size = 16, className = '' }) {
  const Icon = icons[section] ?? FileText;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
