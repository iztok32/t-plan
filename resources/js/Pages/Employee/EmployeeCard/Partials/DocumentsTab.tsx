import { format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { DatePicker } from '@/Components/ui/date-picker';
import { useTranslation } from '@/lib/i18n';
import { ExpiryBadge, getExpiryStatus } from './ExpiryBadge';
import { Field, OptionSelect, TextInput } from './Field';
import FileField from './FileField';
import { newKey } from '../utils';
import type { EmployeeDocument, TabProps } from '../types';

export default function DocumentsTab({ value, onChange, errors, readOnly, options }: TabProps<EmployeeDocument[]>) {
    const { t } = useTranslation();

    const update = (i: number, patch: Partial<EmployeeDocument>) =>
        onChange(value.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

    const add = () =>
        onChange([
            {
                id: null,
                key: newKey(),
                document_type_id: options.documentTypes[0]?.id ?? null,
                title: '',
                valid_from: format(new Date(), 'yyyy-MM-dd'),
                valid_to: null,
                notes: null,
                attachment: null,
                file: null,
                remove_file: false,
            },
            ...value,
        ]);

    const statuses = value.map((d) => getExpiryStatus(d.valid_to, options.expiryWarningDays, d.valid_from));
    const summary = [
        { label: t('Valid'), count: statuses.filter((s) => s === 'valid' || s === 'indefinite').length, variant: 'default' as const },
        { label: t('Expiring soon'), count: statuses.filter((s) => s === 'expiring').length, variant: 'destructive' as const },
        { label: t('Expired'), count: statuses.filter((s) => s === 'expired').length, variant: 'secondary' as const },
    ];
    const typeOptions = options.documentTypes.map((d) => ({ value: String(d.id), label: d.name }));

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {summary.map((s) => (
                        <Badge key={s.label} variant={s.variant} className="gap-1">
                            {s.label}: {s.count}
                        </Badge>
                    ))}
                </div>
                {!readOnly && (
                    <Button type="button" variant="outline" size="sm" className="gap-2" onClick={add}>
                        <Plus className="h-4 w-4" />
                        {t('Add document')}
                    </Button>
                )}
            </div>

            {value.length === 0 && <p className="text-sm text-muted-foreground py-6">{t('No documents entered.')}</p>}

            {value.map((doc, i) => {
                const err = (key: string) => errors[`documents.${i}.${key}`];
                const id = (key: string) => `doc_${i}_${key}`;
                const typeName = options.documentTypes.find((d) => d.id === doc.document_type_id)?.name;

                return (
                    <Card key={doc.id ?? doc.key}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="font-medium">
                                    {doc.title || t('New document')}
                                    {typeName && <span className="text-muted-foreground"> · {typeName}</span>}
                                </span>
                                <ExpiryBadge validFrom={doc.valid_from} validTo={doc.valid_to} warningDays={options.expiryWarningDays} />
                            </div>
                            {!readOnly && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive"
                                    title={t('Remove')}
                                    onClick={() => onChange(value.filter((_, idx) => idx !== i))}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <Field label={t('Document type')} error={err('document_type_id')} htmlFor={id('type')}>
                                    <OptionSelect
                                        id={id('type')}
                                        value={doc.document_type_id}
                                        onChange={(v) => update(i, { document_type_id: v === null ? null : Number(v) })}
                                        options={typeOptions}
                                        allowEmpty={false}
                                        disabled={readOnly}
                                    />
                                </Field>
                                <Field label={t('Title')} error={err('title')} htmlFor={id('title')}>
                                    <TextInput id={id('title')} value={doc.title} onChange={(v) => update(i, { title: v ?? '' })} disabled={readOnly} />
                                </Field>
                                <Field label={t('Valid from')} error={err('valid_from')}>
                                    <DatePicker value={doc.valid_from} onChange={(v) => update(i, { valid_from: v })} clearable={false} disabled={readOnly} />
                                </Field>
                                <Field label={t('Valid until')} error={err('valid_to')}>
                                    <DatePicker
                                        value={doc.valid_to}
                                        onChange={(v) => update(i, { valid_to: v || null })}
                                        placeholder={t('Indefinite')}
                                        disabled={readOnly}
                                    />
                                </Field>
                            </div>
                            <Field label={t('Notes')} error={err('notes')} htmlFor={id('notes')}>
                                <TextInput id={id('notes')} value={doc.notes} onChange={(v) => update(i, { notes: v })} disabled={readOnly} />
                            </Field>
                            <Field label={t('File')}>
                                <FileField value={doc} onChange={(patch) => update(i, patch)} readOnly={readOnly} error={err('file')} />
                            </Field>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
