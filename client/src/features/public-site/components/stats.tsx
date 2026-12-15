import type { Statistic } from "@/shared/lib";
import { StatItem } from "@/shared/ui";

export { StatItem, type StatItemProps } from "@/shared/ui";

export default function Statistics({ items }: { items: readonly Statistic[] }) {
    return (
        <div>
            <div className="stats-grid">
                {items.map((item, index) => <StatItem key={index} {...item} />)}
            </div>
        </div>
    );
}
