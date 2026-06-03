'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createEvent, updateEvent } from '@/lib/actions/events'
import {
  combineDateAndTime,
  eventTypeLabel,
  toDateInputValue,
  toTimeInputValue,
  type EventType,
} from '@/lib/events/helpers'
import type { CalendarEventView } from './types'

interface Option { id: string; label: string }

interface EventDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialDateTime?: { date: Date; time: number } | null
  editingEvent?: CalendarEventView | null
  options: {
    tenants: Option[]
    opportunities: Option[]
    units: Option[]
  }
}

export function EventDrawer({
  open,
  onOpenChange,
  initialDateTime,
  editingEvent,
  options,
}: EventDrawerProps) {
  const [isPending, startTransition] = useTransition()
  const [title, setTitle] = useState('')
  const [type, setType] = useState<EventType | ''>('')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [linkedTenantId, setLinkedTenantId] = useState('')
  const [linkedOpportunityId, setLinkedOpportunityId] = useState('')
  const [linkedUnitId, setLinkedUnitId] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return

    if (editingEvent) {
      setTitle(editingEvent.title)
      setType((editingEvent.type ?? '') as EventType | '')
      setDate(toDateInputValue(editingEvent.startTime))
      setStartTime(toTimeInputValue(editingEvent.startTime))
      setEndTime(editingEvent.endTime ? toTimeInputValue(editingEvent.endTime) : '')
      setLinkedTenantId(editingEvent.tenant ? options.tenants.find((o) => o.label === editingEvent.tenant)?.id ?? '' : '')
      setLinkedOpportunityId(editingEvent.opportunity ? options.opportunities.find((o) => o.label === editingEvent.opportunity)?.id ?? '' : '')
      setLinkedUnitId(editingEvent.unit ? options.units.find((o) => o.label === editingEvent.unit)?.id ?? '' : '')
      setNotes(editingEvent.notes ?? '')
      return
    }

    const baseDate = initialDateTime?.date ?? new Date()
    const baseHour = initialDateTime?.time ?? baseDate.getHours()
    const start = new Date(baseDate)
    start.setHours(baseHour, 0, 0, 0)

    setTitle('')
    setType('')
    setDate(toDateInputValue(start))
    setStartTime(toTimeInputValue(start))
    setEndTime('')
    setLinkedTenantId('')
    setLinkedOpportunityId('')
    setLinkedUnitId('')
    setNotes('')
  }, [open, editingEvent, initialDateTime, options])

  const typeOptions = useMemo<EventType[]>(() => [
    'meeting',
    'site_visit',
    'call',
    'follow_up',
    'internal_review',
    'lease_expiry_reminder',
  ], [])

  const handleSubmit = () => {
    if (!title.trim() || !date || !startTime) {
      toast.error('Something went wrong. Please try again.')
      return
    }

    startTransition(async () => {
      try {
        const start = combineDateAndTime(date, startTime)
        const end = endTime ? combineDateAndTime(date, endTime) : undefined

        if (editingEvent) {
          await updateEvent(editingEvent.id, {
            title,
            type: (type || null) as EventType | null,
            startTime: start,
            endTime: end ?? null,
            linkedTenantId: linkedTenantId || null,
            linkedOpportunityId: linkedOpportunityId || null,
            linkedUnitId: linkedUnitId || null,
            notes: notes || null,
          })
        } else {
          await createEvent({
            title,
            type: (type || undefined) as EventType | undefined,
            startTime: start,
            endTime: end,
            linkedTenantId: linkedTenantId || undefined,
            linkedOpportunityId: linkedOpportunityId || undefined,
            linkedUnitId: linkedUnitId || undefined,
            notes: notes || undefined,
          })
          toast.success('Event created')
        }

        onOpenChange(false)
      } catch {
        toast.error('Something went wrong. Please try again.')
      }
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>{editingEvent ? 'Edit Event' : 'New Event'}</SheetTitle>
          <SheetDescription>
            {editingEvent ? 'Update calendar event details' : 'Create a new calendar event'}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-4 overflow-y-auto max-h-[calc(100vh-180px)]">
          <div>
            <label className="text-xs font-medium">Title *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" />
          </div>

          <div>
            <label className="text-xs font-medium">Event Type</label>
            <Select value={type || undefined} onValueChange={(value) => setType(value as EventType)}>
              <SelectTrigger>
                <SelectValue placeholder="Select event type" />
              </SelectTrigger>
              <SelectContent>
                {typeOptions.map((eventType) => (
                  <SelectItem key={eventType} value={eventType}>
                    {eventTypeLabel(eventType)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Date *</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium">Start Time *</label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium">End Time</label>
            <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>

          <div>
            <label className="text-xs font-medium">Link to Tenant</label>
            <Select value={linkedTenantId || undefined} onValueChange={setLinkedTenantId}>
              <SelectTrigger>
                <SelectValue placeholder="Select tenant" />
              </SelectTrigger>
              <SelectContent>
                {options.tenants.map((tenant) => (
                  <SelectItem key={tenant.id} value={tenant.id}>
                    {tenant.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium">Link to Opportunity</label>
            <Select value={linkedOpportunityId || undefined} onValueChange={setLinkedOpportunityId}>
              <SelectTrigger>
                <SelectValue placeholder="Select opportunity" />
              </SelectTrigger>
              <SelectContent>
                {options.opportunities.map((opportunity) => (
                  <SelectItem key={opportunity.id} value={opportunity.id}>
                    {opportunity.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium">Link to Unit</label>
            <Select value={linkedUnitId || undefined} onValueChange={setLinkedUnitId}>
              <SelectTrigger>
                <SelectValue placeholder="Select unit" />
              </SelectTrigger>
              <SelectContent>
                {options.units.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium">Notes</label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes" />
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
