import type { EventType } from "@/lib/events/helpers";

export interface CalendarEventView {
  id: string;
  type: EventType | null;
  title: string;
  startTime: Date;
  endTime: Date | null;
  tenant?: string;
  opportunity?: string;
  unit?: string;
  assignedTo?: string;
  notes?: string;
}
