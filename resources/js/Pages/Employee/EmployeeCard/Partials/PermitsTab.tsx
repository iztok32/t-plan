import { differenceInCalendarDays, format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { DatePicker } from '@/Components/ui/date-picker';
import { useTranslation } from '@/lib/i18n';
import { ExpiryBadge } from './ExpiryBadge';
import { Field, OptionSelect, SectionTitle, TextInput } from './Field';
import FileField from './FileField';
import { newKey } from '../utils';
import type { ForeignAssignment, PermitsSection, TabProps, WorkPermit } from '../types';

/** Stanje napotitve glede na današnji dan. */
function AssignmentStatus({ from, to }: { from: string; to: string | null }) {
    const { t } = useTranslation();
    const today = new Date();
    if (differenceInCalendarDays(new Date(from), today) > 0) return <Badge variant="outline">{t('Planned')}</Badge>;
    if (to && differenceInCalendarDays(new Date(to), today) < 0) return <Badge variant="secondary">{t('Completed')}</Badge>;
    return <Badge>{t('In progress')}</Badge>;
}

export default function PermitsTab({ value, onChange, errors, readOnly, options }: TabProps<PermitsSection>) {
    const { t } = useTranslation();

    const setPermits = (work_permits: WorkPermit[]) => onChange({ ...value, work_permits });
    const setAssignments = (assignments: ForeignAssignment[]) => onChange({ ...value, assignments });
    const updatePermit = (i: number, patch: Partial<WorkPermit>) =>
        setPermits(value.work_permits.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
    const updateAssignment = (i: number, patch: Partial<ForeignAssignment>) =>
        setAssignments(value.assignments.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));

    const typeOptions = options.workPermitTypes.map((p) => ({ value: p.value, label: t(p.label) }));
    const countryOptions = options.countries
        .filter((c) => c.code !== 'SI')
        .map((c) => ({ value: String(c.id), label: c.name }));

    const removeButton = (onClick: () => void) => !readOnly && (
        <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive" title={t('Remove')} onClick={onClick}>
            <Trash2 className="h-4 w-4" />
        </Button>
    );

    return (
        <div className="space-y-10">
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <SectionTitle>{t('Residence and work permits')}</SectionTitle>
                    {!readOnly && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => setPermits([
                                {
                                    id: null, key: newKey(), type: 'single_permit', number: null, issued_at: null, valid_to: null,
                                    notes: null, attachment: null, file: null, remove_file: false,
                                },
                                ...value.work_permits,
                            ])}
                        >
                            <Plus className="h-4 w-4" />
                            {t('Add permit')}
                        </Button>
                    )}
                </div>

                {value.work_permits.length === 0 && (
                    <p className="text-sm text-muted-foreground">{t('No permits entered. Not needed for Slovenian and EU citizens.')}</p>
                )}

                {value.work_permits.map((p, i) => {
                    const err = (key: string) => errors[`permits.work_permits.${i}.${key}`];
                    const id = (key: string) => `permit_${i}_${key}`;
                    return (
                        <Card key={p.id ?? p.key}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="font-medium">
                                        {typeOptions.find((o) => o.value === p.type)?.label}
                                        {p.number && <span className="text-muted-foreground"> · {p.number}</span>}
                                    </span>
                                    <ExpiryBadge validTo={p.valid_to} warningDays={options.expiryWarningDays} />
                                </div>
                                {removeButton(() => setPermits(value.work_permits.filter((_, idx) => idx !== i)))}
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <Field label={t('Permit type')} error={err('type')} htmlFor={id('type')}>
                                        <OptionSelect id={id('type')} value={p.type} onChange={(v) => v && updatePermit(i, { type: v })} options={typeOptions} allowEmpty={false} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('Permit number')} error={err('number')} htmlFor={id('number')}>
                                        <TextInput id={id('number')} value={p.number} onChange={(v) => updatePermit(i, { number: v })} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('Issued on')} error={err('issued_at')}>
                                        <DatePicker value={p.issued_at} onChange={(v) => updatePermit(i, { issued_at: v || null })} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('Valid until')} error={err('valid_to')}>
                                        <DatePicker value={p.valid_to} onChange={(v) => updatePermit(i, { valid_to: v || null })} placeholder={t('Indefinite')} disabled={readOnly} />
                                    </Field>
                                </div>
                                <Field label={t('Notes')} error={err('notes')} htmlFor={id('notes')}>
                                    <TextInput id={id('notes')} value={p.notes} onChange={(v) => updatePermit(i, { notes: v })} disabled={readOnly} />
                                </Field>
                                <Field label={t('Attachment')}>
                                    <FileField value={p} onChange={(patch) => updatePermit(i, patch)} readOnly={readOnly} error={err('file')} />
                                </Field>
                            </CardContent>
                        </Card>
                    );
                })}
            </section>

            <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <SectionTitle>{t('Foreign assignments (A1)')}</SectionTitle>
                    {!readOnly && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => setAssignments([
                                {
                                    id: null, key: newKey(), country_id: null, from_date: format(new Date(), 'yyyy-MM-dd'), to_date: null,
                                    a1_number: null, notes: null, attachment: null, file: null, remove_file: false,
                                },
                                ...value.assignments,
                            ])}
                        >
                            <Plus className="h-4 w-4" />
                            {t('Add assignment')}
                        </Button>
                    )}
                </div>

                {value.assignments.length === 0 && <p className="text-sm text-muted-foreground">{t('No foreign assignments entered.')}</p>}

                {value.assignments.map((a, i) => {
                    const err = (key: string) => errors[`permits.assignments.${i}.${key}`];
                    const id = (key: string) => `assignment_${i}_${key}`;
                    const countryName = options.countries.find((c) => c.id === a.country_id)?.name;
                    return (
                        <Card key={a.id ?? a.key}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="font-medium">{countryName ?? t('New assignment')}</span>
                                    <AssignmentStatus from={a.from_date} to={a.to_date} />
                                    {!a.attachment && !a.file && !(a.to_date && differenceInCalendarDays(new Date(a.to_date), new Date()) < 0) && (
                                        <Badge variant="destructive">{t('A1 certificate missing')}</Badge>
                                    )}
                                </div>
                                {removeButton(() => setAssignments(value.assignments.filter((_, idx) => idx !== i)))}
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <Field label={t('Country')} error={err('country_id')} htmlFor={id('country')}>
                                        <OptionSelect
                                            id={id('country')}
                                            value={a.country_id}
                                            onChange={(v) => updateAssignment(i, { country_id: v === null ? null : Number(v) })}
                                            options={countryOptions}
                                            disabled={readOnly}
                                        />
                                    </Field>
                                    <Field label={t('From')} error={err('from_date')}>
                                        <DatePicker value={a.from_date} onChange={(v) => updateAssignment(i, { from_date: v })} clearable={false} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('To')} error={err('to_date')}>
                                        <DatePicker value={a.to_date} onChange={(v) => updateAssignment(i, { to_date: v || null })} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('A1 certificate number')} error={err('a1_number')} htmlFor={id('a1')}>
                                        <TextInput id={id('a1')} value={a.a1_number} onChange={(v) => updateAssignment(i, { a1_number: v })} disabled={readOnly} />
                                    </Field>
                                </div>
                                <Field label={t('Notes')} error={err('notes')} htmlFor={id('notes')}>
                                    <TextInput id={id('notes')} value={a.notes} onChange={(v) => updateAssignment(i, { notes: v })} disabled={readOnly} />
                                </Field>
                                <Field label={t('A1 certificate')}>
                                    <FileField value={a} onChange={(patch) => updateAssignment(i, patch)} readOnly={readOnly} error={err('file')} />
                                </Field>
                            </CardContent>
                        </Card>
                    );
                })}
            </section>
        </div>
    );
}
