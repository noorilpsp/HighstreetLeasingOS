'use client';

import { useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Phone, Users, MapPin, Mail, FileText } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { createActivity } from '@/lib/actions/activities';
import { createTask } from '@/lib/actions/tasks';
import type { ActivityPrefill } from '@/lib/activities/helpers';
import {
  mapUiActivityType,
} from '@/lib/activities/helpers';
import type { TaskPrefill, TaskPriority } from '@/lib/tasks/helpers';
import type { UserOption } from '@/lib/actions/users';

// Activity Type Button Group Component
function ActivityTypeButtonGroup({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const types = [
    { id: 'call', label: 'Call', icon: Phone },
    { id: 'meeting', label: 'Meeting', icon: Users },
    { id: 'site-visit', label: 'Site Visit', icon: MapPin },
    { id: 'email', label: 'Email', icon: Mail },
    { id: 'note', label: 'Note', icon: FileText },
  ];

  return (
    <div className="grid grid-cols-5 gap-2 md:flex md:flex-wrap">
      {types.map((type) => {
        const IconComponent = type.icon;
        const isSelected = value === type.id;
        return (
          <button
            key={type.id}
            onClick={() => onChange(type.id)}
            className={`flex flex-col items-center justify-center gap-2 h-16 px-3 py-3 border rounded-lg transition-all md:flex-1 ${
              isSelected
                ? 'bg-[#3b6ef0] border-[#3b6ef0] text-white'
                : 'bg-white border-gray-200 text-gray-500'
            }`}
          >
            <IconComponent size={20} />
            <span className="text-xs font-medium text-center">{type.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// Add Activity Drawer
export function AddActivityDrawer({
  isOpen,
  onOpenChange,
  prefill,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: ActivityPrefill;
}) {
  const [isPending, startTransition] = useTransition();
  const form = useForm({
    defaultValues: {
      type: 'call',
      summary: '',
      description: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({
        type: 'call',
        summary: '',
        description: '',
      });
    }
  }, [isOpen, form]);

  const onSubmit = (data: { type: string; summary: string; description: string }) => {
    startTransition(async () => {
      try {
        await createActivity({
          type: mapUiActivityType(data.type),
          title: data.summary,
          body: data.description || undefined,
          linkedOpportunityId: prefill?.linkedOpportunityId,
          linkedTenantId: prefill?.linkedTenantId,
          linkedUnitId: prefill?.linkedUnitId,
          linkedLeaseId: prefill?.linkedLeaseId,
          occurredAt: new Date(),
        });
        toast.success('Activity logged');
        onOpenChange(false);
        form.reset();
      } catch {
        toast.error('Something went wrong. Please try again.');
      }
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>Log Activity</SheetTitle>
          <SheetDescription>
            Record an activity related to this opportunity
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-6 overflow-y-auto max-h-[calc(100vh-200px)]"
          >
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Activity Type</FormLabel>
                  <FormControl>
                    <ActivityTypeButtonGroup
                      value={field.value}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="summary"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Summary</FormLabel>
                  <FormControl>
                    <Input placeholder="Brief summary of the activity" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Details</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Additional details about the activity"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <SheetFooter className="flex gap-2 pt-6">
              <SheetClose asChild>
                <Button variant="outline">Cancel</Button>
              </SheetClose>
              <Button
                type="submit"
                disabled={isPending}
                style={{ backgroundColor: 'var(--accent)' }}
                className="text-white"
              >
                {isPending ? 'Saving...' : 'Save Activity'}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}

// Add Task Drawer
export function AddTaskDrawer({
  isOpen,
  onOpenChange,
  prefill,
  users = [],
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: TaskPrefill;
  users?: UserOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const form = useForm({
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium' as TaskPriority,
      assignee: '',
      dueDate: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({
        title: '',
        description: '',
        priority: 'medium',
        assignee: '',
        dueDate: '',
      });
    }
  }, [isOpen, form]);

  const onSubmit = (data: {
    title: string;
    description: string;
    priority: TaskPriority;
    assignee: string;
    dueDate: string;
  }) => {
    startTransition(async () => {
      try {
        await createTask({
          title: data.title,
          notes: data.description || undefined,
          priority: data.priority,
          assignedTo: data.assignee || undefined,
          dueDate: data.dueDate ? new Date(`${data.dueDate}T12:00:00`) : undefined,
          linkedOpportunityId: prefill?.linkedOpportunityId,
          linkedTenantId: prefill?.linkedTenantId,
          linkedUnitId: prefill?.linkedUnitId,
        });
        toast.success('Task created');
        onOpenChange(false);
        form.reset();
      } catch {
        toast.error('Something went wrong. Please try again.');
      }
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>Add Task</SheetTitle>
          <SheetDescription>
            Create a new task for this opportunity
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-6 overflow-y-auto max-h-[calc(100vh-200px)]"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Task Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter task title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Task description" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="assignee"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign To</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team member" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Due Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <SheetFooter className="flex gap-2 pt-6">
              <SheetClose asChild>
                <Button variant="outline">Cancel</Button>
              </SheetClose>
              <Button
                type="submit"
                disabled={isPending}
                style={{ backgroundColor: 'var(--accent)' }}
                className="text-white"
              >
                {isPending ? 'Creating...' : 'Create Task'}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}

// Move to LOI Drawer
export function MoveToLoiDrawer({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const form = useForm({
    defaultValues: {
      loiIssuedDate: '',
      loiExpiryDate: '',
      notes: '',
    },
  });

  const onSubmit = (data: any) => {
    console.log('Move to LOI:', data);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>Move to LOI</SheetTitle>
          <SheetDescription>
            Transition this opportunity to the LOI stage
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-6 overflow-y-auto max-h-[calc(100vh-200px)]"
          >
            <FormField
              control={form.control}
              name="loiIssuedDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LOI Issued Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="loiExpiryDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LOI Expiry Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional notes about the LOI"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <SheetFooter className="flex gap-2 pt-6">
              <SheetClose asChild>
                <Button variant="outline">Cancel</Button>
              </SheetClose>
              <Button
                type="submit"
                style={{ backgroundColor: 'var(--accent)' }}
                className="text-white"
              >
                Move to LOI
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}

// New Commercial Terms Drawer
export function NewCommercialTermsDrawer({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const form = useForm({
    defaultValues: {
      askingRent: '',
      proposedRent: '',
      leaseTerm: '',
      rentFreePeriod: '',
      fitoutContribution: '',
      serviceCharge: '',
      annualEscalation: '',
      notes: '',
    },
  });

  const onSubmit = (data: any) => {
    console.log('New Commercial Terms:', data);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>New Commercial Terms</SheetTitle>
          <SheetDescription>
            Create a new version of commercial terms for this opportunity
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-6 overflow-y-auto max-h-[calc(100vh-200px)]"
          >
            <FormField
              control={form.control}
              name="askingRent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Asking Rent (psf/yr)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0.00" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="proposedRent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Proposed Rent (psf/yr)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0.00" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="leaseTerm"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lease Term (months)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="60" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rentFreePeriod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rent-free Period (months)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="fitoutContribution"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fit-out Contribution ($)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0.00" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="serviceCharge"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Charge (psf/yr)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0.00" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="annualEscalation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Annual Escalation (%)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="0.00" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Additional notes" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <SheetFooter className="flex gap-2 pt-6">
              <SheetClose asChild>
                <Button variant="outline">Cancel</Button>
              </SheetClose>
              <Button
                type="submit"
                style={{ backgroundColor: 'var(--accent)' }}
                className="text-white"
              >
                Create Version
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
