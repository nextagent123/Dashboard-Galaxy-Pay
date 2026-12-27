import Icon from "./Icon";
import StatCard from "./StatCard";

// Ô chỉ số của báo cáo dịch vụ OTA.
export default function TicketStatCard({ icon, ...rest }) {
  return <StatCard {...rest} icon={<Icon paths={icon} size={22} />} />;
}
