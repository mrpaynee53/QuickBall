import { Icon, type IconName } from "./Icon";

export function EmptyState({ icon = "box", title, description }: { icon?: IconName; title: string; description: string }) {
  return (
    <div className="empty">
      <Icon name={icon} size={40} className="empty-icon" />
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
