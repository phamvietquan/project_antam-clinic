type BadgeVariant = 'confirmed' | 'pending' | 'completed' | 'danger' | 'primary';

interface StatusBadgeProps {
  variant: BadgeVariant;
  label: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  confirmed: 'bg-status-confirmedBg text-status-confirmedText',
  pending: 'bg-status-pendingBg text-status-pendingText',
  completed: 'bg-status-completedBg text-status-completedText',
  danger: 'bg-status-dangerBg text-status-dangerText',
  primary: 'bg-primary-light text-primary',
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]}`}
    >
      {label}
    </span>
  );
}
