'use client';

import { useState } from 'react';
import { Kanban, Users, FileText, MessageSquare, ArrowRight } from 'lucide-react';
import {
  NewOpportunityDrawer,
  NewTenantDrawer,
  NewLeaseDrawer,
  LogActivityDrawer,
} from '@/components/leasing-os/form-drawers';

export default function FormsPage() {
  const [showOpportunity, setShowOpportunity] = useState(false);
  const [showTenant, setShowTenant] = useState(false);
  const [showLease, setShowLease] = useState(false);
  const [showActivity, setShowActivity] = useState(false);

  const forms = [
    {
      id: 'opportunity',
      title: 'New Opportunity',
      description: 'Create a new leasing opportunity',
      icon: Kanban,
      onClick: () => setShowOpportunity(true),
    },
    {
      id: 'tenant',
      title: 'New Tenant',
      description: 'Add a new tenant to the system',
      icon: Users,
      onClick: () => setShowTenant(true),
    },
    {
      id: 'lease',
      title: 'New Lease',
      description: 'Record a signed lease agreement',
      icon: FileText,
      onClick: () => setShowLease(true),
    },
    {
      id: 'activity',
      title: 'Log Activity',
      description: 'Record a call, meeting, or note',
      icon: MessageSquare,
      onClick: () => setShowActivity(true),
    },
  ];

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="px-6 py-8">
        <div className="max-w-6xl">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Form Components
            </h1>
            <p className="text-gray-600">Preview all form drawers</p>
          </div>

          {/* Forms Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {forms.map((form) => {
              const Icon = form.icon;
              return (
                <button
                  key={form.id}
                  onClick={form.onClick}
                  className="p-6 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md hover:border-blue-500 transition-all text-left group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: 'rgba(59, 110, 240, 0.1)' }}
                    >
                      <Icon size={24} style={{ color: '#3b6ef0' }} />
                    </div>
                    <ArrowRight
                      size={20}
                      className="text-gray-400 group-hover:text-blue-500 transition-colors"
                    />
                  </div>

                  <h2 className="text-lg font-semibold text-gray-900 mb-1">
                    {form.title}
                  </h2>
                  <p className="text-sm text-gray-600">{form.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Drawers */}
      <NewOpportunityDrawer
        isOpen={showOpportunity}
        onOpenChange={setShowOpportunity}
      />
      <NewTenantDrawer isOpen={showTenant} onOpenChange={setShowTenant} />
      <NewLeaseDrawer isOpen={showLease} onOpenChange={setShowLease} />
      <LogActivityDrawer isOpen={showActivity} onOpenChange={setShowActivity} />
    </div>
  );
}
