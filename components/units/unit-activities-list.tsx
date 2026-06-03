"use client";

import { Phone, FileText, BookOpen, Mail, MapPin } from "lucide-react";
import type { UnitActivityRecord } from "@/lib/actions/units";

const activityIcons = {
  call: Phone,
  email: Mail,
  note: BookOpen,
  meeting: FileText,
  site_visit: MapPin,
} as const;

const activityColors: Record<string, string> = {
  call: "#3b82f6",
  email: "#ec4899",
  note: "#8b5cf6",
  meeting: "#10b981",
  site_visit: "#16a34a",
};

interface UnitActivitiesListProps {
  activities: UnitActivityRecord[];
}

export function UnitActivitiesList({ activities }: UnitActivitiesListProps) {
  if (activities.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        No recent activity recorded for this unit.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity) => {
        const IconComponent =
          activityIcons[activity.type as keyof typeof activityIcons] ?? FileText;
        const color = activityColors[activity.type] ?? "#9ca3af";

        return (
          <div key={activity.id} className="flex items-center gap-4">
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                backgroundColor: `${color}20`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <IconComponent size={20} style={{ color }} />
            </div>
            <div className="flex-1">
              <p style={{ color: "var(--text-primary)" }}>
                {activity.body ?? activity.title}
              </p>
              <p
                className="text-xs mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                {activity.timeLabel}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
