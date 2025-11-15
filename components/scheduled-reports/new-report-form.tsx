'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { createScheduledReport } from '@/app/actions/scheduled-reports';
import type { ReportTemplateType, ReportDateRangeType, ReportFrequency } from '@/app/actions/scheduled-reports';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const formSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  description: z.string().optional(),
  templateType: z.enum([
    'executive_summary',
    'detailed_analytics',
    'competitive_intel',
    'content_performance',
    'cost_analysis',
    'custom',
  ]),
  dateRangeType: z.enum([
    'last_7_days',
    'last_30_days',
    'last_week',
    'last_month',
    'month_to_date',
    'quarter_to_date',
    'year_to_date',
    'custom',
  ]),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  dayOfWeek: z.number().min(0).max(6).optional(),
  dayOfMonth: z.number().min(1).max(31).optional(),
  timeOfDay: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)'),
  timezone: z.string(),
  recipients: z.string().min(1, 'At least one recipient is required'),
  ccRecipients: z.string().optional(),
  format: z.enum(['pdf', 'html', 'both']),
  includeCsv: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

interface NewReportFormProps {
  orgId: string;
  userId: string;
  templates: any[];
}

const TEMPLATE_LABELS: Record<ReportTemplateType, string> = {
  executive_summary: 'Executive Summary',
  detailed_analytics: 'Detailed Analytics',
  competitive_intel: 'Competitive Intelligence',
  content_performance: 'Content Performance',
  cost_analysis: 'Cost Analysis',
  custom: 'Custom',
};

const DATE_RANGE_LABELS: Record<ReportDateRangeType, string> = {
  last_7_days: 'Last 7 Days',
  last_30_days: 'Last 30 Days',
  last_week: 'Last Week',
  last_month: 'Last Month',
  month_to_date: 'Month to Date',
  quarter_to_date: 'Quarter to Date',
  year_to_date: 'Year to Date',
  custom: 'Custom Range',
};

const FREQUENCY_LABELS: Record<ReportFrequency, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export function NewReportForm({ orgId, userId, templates }: NewReportFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
      templateType: 'executive_summary',
      dateRangeType: 'last_30_days',
      frequency: 'weekly',
      dayOfWeek: 1, // Monday
      timeOfDay: '09:00',
      timezone: 'UTC',
      recipients: '',
      ccRecipients: '',
      format: 'html',
      includeCsv: false,
    },
  });

  const frequency = form.watch('frequency');
  const selectedTemplateType = form.watch('templateType');

  const selectedTemplate = templates.find((t) => {
    const categoryMap: Record<string, ReportTemplateType> = {
      executive: 'executive_summary',
      analytics: 'detailed_analytics',
      competitive: 'competitive_intel',
      content: 'content_performance',
      cost: 'cost_analysis',
    };
    return categoryMap[t.category] === selectedTemplateType;
  });

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true);
    try {
      // Parse recipients (comma or newline separated)
      const recipients = values.recipients
        .split(/[,\n]/)
        .map((email) => email.trim())
        .filter((email) => email.length > 0);

      const ccRecipients = values.ccRecipients
        ? values.ccRecipients
            .split(/[,\n]/)
            .map((email) => email.trim())
            .filter((email) => email.length > 0)
        : [];

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const invalidRecipients = [...recipients, ...ccRecipients].filter(
        (email) => !emailRegex.test(email)
      );

      if (invalidRecipients.length > 0) {
        toast.error(`Invalid email addresses: ${invalidRecipients.join(', ')}`);
        setIsSubmitting(false);
        return;
      }

      const result = await createScheduledReport({
        orgId,
        createdBy: userId,
        name: values.name,
        description: values.description || undefined,
        templateType: values.templateType,
        dateRangeType: values.dateRangeType,
        frequency: values.frequency,
        dayOfWeek: frequency === 'weekly' ? values.dayOfWeek : undefined,
        dayOfMonth: frequency === 'monthly' ? values.dayOfMonth : undefined,
        timeOfDay: `${values.timeOfDay}:00`,
        timezone: values.timezone,
        format: values.format,
        recipients,
        ccRecipients: ccRecipients.length > 0 ? ccRecipients : undefined,
        includeCsv: values.includeCsv,
      });

      if (result.success) {
        toast.success('Scheduled report created successfully');
        router.push('/dashboard/settings/reports');
      } else {
        toast.error(`Failed to create report: ${result.error}`);
      }
    } catch (error) {
      toast.error('An error occurred while creating the report');
      console.error('Error creating report:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Name and describe your scheduled report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Report Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Weekly Executive Summary" {...field} />
                  </FormControl>
                  <FormDescription>A descriptive name for this report</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Weekly summary of key metrics and trends..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Brief description of what this report contains</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Report Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Report Configuration</CardTitle>
            <CardDescription>Choose template and data range</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="templateType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Report Template</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a template" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(TEMPLATE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedTemplate && (
                    <FormDescription>{selectedTemplate.description}</FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dateRangeType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date Range</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select date range" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(DATE_RANGE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>Data period to include in the report</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="format"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Report Format</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select format" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="html">HTML (Email)</SelectItem>
                      <SelectItem value="pdf">PDF Attachment</SelectItem>
                      <SelectItem value="both">Both HTML and PDF</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>How the report will be delivered</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Schedule Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Schedule Configuration</CardTitle>
            <CardDescription>When and how often to generate this report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="frequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Frequency</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {frequency === 'weekly' && (
              <FormField
                control={form.control}
                name="dayOfWeek"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Day of Week</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value?.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select day" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DAYS_OF_WEEK.map((day, index) => (
                          <SelectItem key={index} value={index.toString()}>
                            {day}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {frequency === 'monthly' && (
              <FormField
                control={form.control}
                name="dayOfMonth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Day of Month</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="31"
                        placeholder="1"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                      />
                    </FormControl>
                    <FormDescription>Day of the month (1-31)</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="timeOfDay"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time of Day</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormDescription>Time to generate and send the report</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Timezone</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Recipients */}
        <Card>
          <CardHeader>
            <CardTitle>Recipients</CardTitle>
            <CardDescription>Who should receive this report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="recipients"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="email1@example.com, email2@example.com"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Email addresses separated by commas or newlines
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ccRecipients"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CC (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="cc@example.com" {...field} />
                  </FormControl>
                  <FormDescription>
                    CC recipients separated by commas or newlines
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/dashboard/settings/reports')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Report'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
