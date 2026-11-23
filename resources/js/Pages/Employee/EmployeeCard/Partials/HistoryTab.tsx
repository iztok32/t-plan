import { format } from 'date-fns';
import { ArrowRight, History } from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Skeleton } from '@/Components/ui/skeleton';
import { useTranslation } from '@/lib/i18n';
import { SECTION_LABELS } from '../sections';
import type { CardOptions, HistoryEntry } from '../types';

const FIELD_LABELS: Record<string, string> = {
    employee_number: 'Employee number', first_name: 'First name', last_name: 'Last name', gender: 'Gender',
    email: 'Email', phone: 'Phone', work_phone: 'Work phone', department_id: 'Department', job_title_id: 'Job Title',
    is_active: 'Active employee', notes: 'Notes', user_id: 'User',
    emso: 'EMŠO', tax_number: 'Tax number', date_of_birth: 'Date of birth', place_of_birth: 'Place of birth',
    citizenship_country_id: 'Citizenship', iban: 'IBAN', bank_name: 'Bank',
    address: 'Address', postal_code: 'Postal code', city: 'City', country_id: 'Country',
    type: 'Type', contract_number: 'Contract number', start_date: 'Start date', end_date: 'End date',
    probation_end_date: 'End of probation', notice_period_days: 'Notice period (days)',
    daily_hours: 'Daily hours', weekly_hours: 'Weekly hours',
    degree_level: 'Education level', institution: 'Institution', field_of_study: 'Field of study',
    title: 'Title', issuer: 'Issuer', issued_at: 'Issued on', expires_at: 'Valid until',
    document_type_id: 'Document type', valid_from: 'Valid from', valid_to: 'Valid until',
    full_name: 'Full name', relation: 'Relation', is_primary: 'Primary', birth_date: 'Date of birth',
    number: 'Permit number', from_date: 'From', to_date: 'To', a1_number: 'A1 certificate number',
};

const RECORD_LABELS: Record<string, string> = {
    Employee: 'Employee', EmployeeAddress: 'Address', EmployeeContract: 'Contract', EmployeeEducation: 'Education',
    EmployeeQualification: 'Certificate', EmployeeDocument: 'Document', EmployeeEmergencyContact: 'Emergency contact',
    EmployeeChild: 'Child', EmployeeWorkPermit: 'Permit', EmployeeForeignAssignment: 'Foreign assignment',
};

const EVENTS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    created: { label: 'Added', variant: 'default' },
    updated: { label: 'Changed', variant: 'outline' },
    deleted: { label: 'Deleted', variant: 'destructive' },
    restored: { label: 'Restored', variant: 'secondary' },
};

const ISO_DATE = /^(\d{4}-\d{2}-\d{2})(T00:00:00(\.0+)?Z)?$/;

export default function HistoryTab({ entries, options }: { entries: HistoryEntry[] | undefined; options: CardOptions }) {
    const { t } = useTranslation();

    const enumLabels: Record<string, string> = Object.fromEntries(
        [...options.contractTypes, ...options.workPermitTypes, ...options.educationLevels].map((o) => [o.value, o.label]),
    );

    const display = (field: string, value: unknown): string => {
        if (value === null || value === undefined || value === '') return '—';
        if (typeof value === 'boolean') return value ? t('Yes') : t('No');
        if (field === 'gender') return value === 'f' ? t('Female') : t('Male');
        const text = String(value);
        const date = text.match(ISO_DATE);
        if (date) return format(new Date(date[1]), 'dd.MM.yyyy');
        if ((field === 'type' || field === 'degree_level') && enumLabels[text]) return t(enumLabels[text]);
        return text;
    };

    if (entries === undefined) {
        return (
            <div className="space-y-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
        );
    }

    if (entries.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
                <History className="h-8 w-8" />
                <p className="text-sm">{t('No changes recorded yet.')}</p>
            </div>
        );
    }

    return (
        <ol className="space-y-3">
            {entries.map((entry) => {
                const event = EVENTS[entry.event] ?? EVENTS.updated;
                return (
                    <li key={entry.id} className="rounded-lg border p-4">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-medium">{format(new Date(entry.date), 'dd.MM.yyyy HH:mm')}</span>
                            <span className="text-muted-foreground">{entry.user ?? t('System')}</span>
                            <Badge variant={event.variant}>{t(event.label)}</Badge>
                            <Badge variant="secondary">{t(SECTION_LABELS[entry.section] ?? entry.section)}</Badge>
                            <span className="text-muted-foreground">{t(RECORD_LABELS[entry.record] ?? entry.record)}</span>
                        </div>
                        {entry.changes.length > 0 && (
                            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-[minmax(10rem,auto)_1fr]">
                                {entry.changes.map((c) => (
                                    <div key={c.field} className="contents">
                                        <dt className="text-muted-foreground">{t(FIELD_LABELS[c.field] ?? c.field)}</dt>
                                        <dd className="flex flex-wrap items-center gap-2 break-all">
                                            {entry.event === 'updated' && (
                                                <>
                                                    <span className="text-muted-foreground line-through">{display(c.field, c.old)}</span>
                                                    <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                                                </>
                                            )}
                                            <span>{display(c.field, entry.event === 'deleted' ? c.old : c.new)}</span>
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
