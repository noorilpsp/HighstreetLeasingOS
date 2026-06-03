'use client';

import { useEffect, useState, useTransition } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'sonner';
import { Phone, Users, MapPin, Mail, FileText, AlertCircle } from 'lucide-react';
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
  FormDescription,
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
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from '@/components/ui/alert';
import {
  createActivity,
  getActivityFormOptions,
} from '@/lib/actions/activities';
import type { ActivityFormOptions, ActivityPrefill } from '@/lib/activities/helpers';
import {
  formatDateTimeLocalValue,
  mapUiActivityType,
  parseDateTimeLocalValue,
} from '@/lib/activities/helpers';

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
    <div className="grid grid-cols-5 gap-2 md:flex md:flex-wrap mb-6">
      {types.map((type) => {
        const IconComponent = type.icon;
        const isSelected = value === type.id;
        return (
          <button
            key={type.id}
            onClick={() => onChange(type.id)}
            className={`flex flex-col items-center justify-center gap-2 h-16 px-3 py-3 rounded-lg transition-all md:flex-1 ${
              isSelected
                ? 'bg-blue-500 text-white border border-blue-500'
                : 'bg-white text-gray-600 border border-gray-300 hover:border-gray-400'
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

// New Opportunity Drawer
export function NewOpportunityDrawer({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const form = useForm({
    defaultValues: {
      title: '',
      type: 'renewal',
      priority: 'medium',
      assignedTo: '',
      tenant: '',
      unit: '',
      askingRent: '',
      proposedRent: '',
      leaseTerm: '',
      rentFree: '',
      closeDate: '',
      leadSource: '',
      notes: '',
    },
  });

  const [expandTerms, setExpandTerms] = useState(false);

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>New Opportunity</SheetTitle>
          <SheetDescription>Create a new leasing opportunity</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form className="flex flex-col gap-6 py-4 overflow-y-auto">
            {/* BASIC INFO */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Basic Info
              </h3>

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Opportunity Title <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Starbucks — Unit B-204 Renewal"
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Opportunity Type <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="renewal">Renewal</SelectItem>
                        <SelectItem value="expansion">Expansion</SelectItem>
                        <SelectItem value="relocation">Relocation</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Priority</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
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
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="assignedTo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Assigned To <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="noor">Noor</SelectItem>
                        <SelectItem value="sara">Sara</SelectItem>
                        <SelectItem value="ahmed">Ahmed</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            {/* TENANT & UNIT */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Tenant & Unit
              </h3>

              <FormField
                control={form.control}
                name="tenant"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Tenant <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="nike">Nike</SelectItem>
                        <SelectItem value="zara">Zara</SelectItem>
                        <SelectItem value="hm">H&M</SelectItem>
                        <SelectItem value="starbucks">Starbucks</SelectItem>
                        <SelectItem value="mcdonalds">McDonald's</SelectItem>
                        <SelectItem value="carrefour">Carrefour</SelectItem>
                        <SelectItem value="adidas">Adidas</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Primary Unit <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="a101">A-101</SelectItem>
                        <SelectItem value="a102">A-102</SelectItem>
                        <SelectItem value="b204">B-204</SelectItem>
                        <SelectItem value="b205">B-205</SelectItem>
                        <SelectItem value="c310">C-310</SelectItem>
                        <SelectItem value="c311">C-311</SelectItem>
                        <SelectItem value="f01">F-01</SelectItem>
                        <SelectItem value="f08">F-08</SelectItem>
                        <SelectItem value="l02">L-02</SelectItem>
                        <SelectItem value="d401">D-401</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            {/* INITIAL TERMS */}
            <div>
              <button
                type="button"
                onClick={() => setExpandTerms(!expandTerms)}
                className="text-xs uppercase tracking-wide text-blue-500 font-semibold border-t pt-4 pb-2 hover:text-blue-600"
              >
                {expandTerms ? '- Remove initial terms' : '+ Add initial terms'}
              </button>

              {expandTerms && (
                <div className="mt-4 space-y-4">
                  <FormField
                    control={form.control}
                    name="askingRent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Asking Rent (EGP/month)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="proposedRent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Proposed Rent (EGP/month)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="leaseTerm"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lease Term</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="1">1 year</SelectItem>
                            <SelectItem value="2">2 years</SelectItem>
                            <SelectItem value="3">3 years</SelectItem>
                            <SelectItem value="4">4 years</SelectItem>
                            <SelectItem value="5">5 years</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="rentFree"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rent-Free Period (months)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>

            {/* OTHER */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Other
              </h3>

              <FormField
                control={form.control}
                name="closeDate"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Expected Close Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="leadSource"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Lead Source</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="cold">Cold Outreach</SelectItem>
                        <SelectItem value="broker">Broker Referral</SelectItem>
                        <SelectItem value="inbound">Inbound Inquiry</SelectItem>
                        <SelectItem value="existing">Existing Tenant</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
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
                      <Textarea placeholder="Add any notes..." {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>

        <SheetFooter className="border-t pt-4 mt-6">
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <Button className="bg-blue-500 text-white hover:bg-blue-600">
            Create Opportunity
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// New Tenant Drawer
export function NewTenantDrawer({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const form = useForm({
    defaultValues: {
      legalName: '',
      tradeName: '',
      category: '',
      nationality: '',
      contactName: '',
      role: '',
      phone: '',
      email: '',
      taxId: '',
      crNumber: '',
      website: '',
      notes: '',
    },
  });

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>New Tenant</SheetTitle>
          <SheetDescription>Add a new tenant to the system</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form className="flex flex-col gap-6 py-4 overflow-y-auto">
            {/* COMPANY INFO */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Company Info
              </h3>

              <FormField
                control={form.control}
                name="legalName"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Legal Name <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter legal name" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tradeName"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Trade Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Leave blank if same as legal name" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Leave blank if same as legal name
                    </FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Category <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="fb">F&B</SelectItem>
                        <SelectItem value="fashion">Fashion</SelectItem>
                        <SelectItem value="sports">Sports</SelectItem>
                        <SelectItem value="luxury">Luxury</SelectItem>
                        <SelectItem value="lifestyle">Home & Lifestyle</SelectItem>
                        <SelectItem value="anchor">Anchor</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="nationality"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nationality</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter nationality" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* PRIMARY CONTACT */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Primary Contact
              </h3>

              <FormField
                control={form.control}
                name="contactName"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Contact Name <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter contact name" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Role</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="decision">Decision Maker</SelectItem>
                        <SelectItem value="legal">Legal</SelectItem>
                        <SelectItem value="finance">Finance</SelectItem>
                        <SelectItem value="operations">Operations</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="+20 100 000 0000" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="email@company.com" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* ADDITIONAL INFO */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Additional Info
              </h3>

              <FormField
                control={form.control}
                name="taxId"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Tax ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter tax ID" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="crNumber"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>CR Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter CR number" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com" {...field} />
                    </FormControl>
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
                      <Textarea placeholder="Add any notes..." {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>

        <SheetFooter className="border-t pt-4 mt-6">
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <Button className="bg-blue-500 text-white hover:bg-blue-600">
            Create Tenant
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// New Lease Drawer
export function NewLeaseDrawer({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const form = useForm({
    defaultValues: {
      unit: '',
      tenant: '',
      startDate: '',
      endDate: '',
      commencementDate: '',
      rentCommencementDate: '',
      monthlyRent: '',
      annualEscalation: '',
      rentFree: '',
      fitOut: '',
      serviceCharge: '',
      deposit: '',
      linkedOpportunity: '',
      notes: '',
    },
  });

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full md:w-[480px]">
        <SheetHeader>
          <SheetTitle>New Lease</SheetTitle>
          <SheetDescription>Record a signed lease agreement</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form className="flex flex-col gap-6 py-4 overflow-y-auto">
            {/* INFO BANNER */}
            <Alert variant="default" className="border-l-4 border-blue-400 bg-blue-50">
              <AlertCircle className="h-4 w-4 text-blue-600" />
              <AlertTitle className="text-blue-900 text-sm font-semibold">
                Only create a lease for signed agreements
              </AlertTitle>
              <AlertDescription className="text-blue-800 text-sm">
                Use Opportunities for active negotiations.
              </AlertDescription>
            </Alert>

            {/* LEASE PARTIES */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Lease Parties
              </h3>

              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Unit <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="a101">A-101</SelectItem>
                        <SelectItem value="a102">A-102</SelectItem>
                        <SelectItem value="b204">B-204</SelectItem>
                        <SelectItem value="b205">B-205</SelectItem>
                        <SelectItem value="c310">C-310</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tenant"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Tenant <span className="text-red-500">*</span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="nike">Nike</SelectItem>
                        <SelectItem value="zara">Zara</SelectItem>
                        <SelectItem value="starbucks">Starbucks</SelectItem>
                        <SelectItem value="hm">H&M</SelectItem>
                        <SelectItem value="mcdonalds">McDonald's</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            {/* LEASE DATES */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Lease Dates
              </h3>

              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Start Date <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      End Date <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Lease term will be calculated automatically
                    </FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="commencementDate"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Commencement Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      When tenant takes possession
                    </FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="rentCommencementDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rent Commencement Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      When rent payments begin
                    </FormDescription>
                  </FormItem>
                )}
              />
            </div>

            {/* COMMERCIAL TERMS */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Commercial Terms
              </h3>

              <FormField
                control={form.control}
                name="monthlyRent"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>
                      Monthly Rent (EGP) <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="annualEscalation"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Annual Escalation %</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="rentFree"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Rent-Free Period (months)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fitOut"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Fit-Out Contribution (EGP)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="serviceCharge"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Service Charge (EGP/month)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="deposit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Security Deposit (EGP)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Usually 2–3 months rent
                    </FormDescription>
                  </FormItem>
                )}
              />
            </div>

            {/* OTHER */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Other
              </h3>

              <FormField
                control={form.control}
                name="linkedOpportunity"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Linked Opportunity</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select an opportunity..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="opp1">Starbucks — Unit B-204</SelectItem>
                        <SelectItem value="opp2">Nike — Unit A-101</SelectItem>
                      </SelectContent>
                    </Select>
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
                      <Textarea placeholder="Add any notes..." {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>

        <SheetFooter className="border-t pt-4 mt-6">
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <Button className="bg-blue-500 text-white hover:bg-blue-600">
            Create Lease
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// Log Activity Drawer
export function LogActivityDrawer({
  isOpen,
  onOpenChange,
  prefill,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: ActivityPrefill;
}) {
  const [isPending, startTransition] = useTransition();
  const [linkOptions, setLinkOptions] = useState<ActivityFormOptions>({
    tenants: [],
    opportunities: [],
    units: [],
  });

  const form = useForm({
    defaultValues: {
      activityType: 'call',
      title: '',
      dateTime: formatDateTimeLocalValue(new Date()),
      notes: '',
      tenant: '',
      opportunity: '',
      unit: '',
      outcome: '',
      followUpReminder: false,
      reminderDate: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({
        activityType: 'call',
        title: '',
        dateTime: formatDateTimeLocalValue(new Date()),
        notes: '',
        tenant: prefill?.linkedTenantId ?? '',
        opportunity: prefill?.linkedOpportunityId ?? '',
        unit: prefill?.linkedUnitId ?? '',
        outcome: '',
        followUpReminder: false,
        reminderDate: '',
      });

      void getActivityFormOptions().then(setLinkOptions);
    }
  }, [isOpen, form, prefill]);

  const activityType = form.watch('activityType');
  const showOutcome = activityType === 'call' || activityType === 'meeting';

  const titlePlaceholders: Record<string, string> = {
    call: 'What was discussed?',
    meeting: 'Meeting summary',
    'site-visit': 'Visit notes',
    email: 'Email subject',
    note: 'Note title',
  };

  const handleSubmit = (data: {
    activityType: string;
    title: string;
    dateTime: string;
    notes: string;
    tenant: string;
    opportunity: string;
    unit: string;
  }) => {
    startTransition(async () => {
      try {
        await createActivity({
          type: mapUiActivityType(data.activityType),
          title: data.title,
          body: data.notes || undefined,
          occurredAt: parseDateTimeLocalValue(data.dateTime),
          linkedTenantId: data.tenant || undefined,
          linkedOpportunityId: data.opportunity || undefined,
          linkedUnitId: data.unit || undefined,
          linkedLeaseId: prefill?.linkedLeaseId,
        });
        toast.success('Activity logged');
        onOpenChange(false);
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
          <SheetDescription>Record an interaction or note</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            id="log-activity-form"
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col gap-6 py-4 overflow-y-auto"
          >
            {/* ACTIVITY TYPE */}
            <div>
              <FormField
                control={form.control}
                name="activityType"
                render={({ field }) => (
                  <FormItem>
                    <ActivityTypeButtonGroup
                      value={field.value}
                      onChange={field.onChange}
                    />
                  </FormItem>
                )}
              />
            </div>

            {/* TITLE */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Title <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={
                        titlePlaceholders[activityType] || 'Enter title'
                      }
                      {...field}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* DATE & TIME */}
            <FormField
              control={form.control}
              name="dateTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Date & Time <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* NOTES */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add details..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* LINK TO */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-gray-500 font-semibold border-t pt-4 mb-4">
                Link To (optional)
              </h3>

              <FormField
                control={form.control}
                name="tenant"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Tenant</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a tenant..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {linkOptions.tenants.map((tenant) => (
                          <SelectItem key={tenant.id} value={tenant.id}>
                            {tenant.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="opportunity"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Opportunity</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select an opportunity..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {linkOptions.opportunities.map((opp) => (
                          <SelectItem key={opp.id} value={opp.id}>
                            {opp.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a unit..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {linkOptions.units.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.unitNumber}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            {/* OUTCOME - Show only for Call and Meeting */}
            {showOutcome && (
              <FormField
                control={form.control}
                name="outcome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outcome</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="neutral">Neutral</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                        <SelectItem value="no-answer">No Answer</SelectItem>
                        <SelectItem value="left-message">
                          Left Message
                        </SelectItem>
                        <SelectItem value="followup">
                          Follow-up Required
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            )}
          </form>
        </Form>

        <SheetFooter className="border-t pt-4 mt-6">
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <Button
            type="submit"
            form="log-activity-form"
            disabled={isPending}
            className="bg-blue-500 text-white hover:bg-blue-600"
          >
            {isPending ? 'Saving...' : 'Save Activity'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
