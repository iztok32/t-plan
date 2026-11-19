import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { DatePicker } from '@/Components/ui/date-picker';
import { useTranslation } from '@/lib/i18n';
import { ExpiryBadge } from './ExpiryBadge';
import { Field, OptionSelect, SectionTitle, TextInput } from './Field';
import FileField from './FileField';
import { newKey } from '../utils';
import type { CompetencesSection, Education, Qualification, TabProps } from '../types';

export default function CompetencesTab({ value, onChange, errors, readOnly, options }: TabProps<CompetencesSection>) {
    const { t } = useTranslation();

    const setEducation = (education: Education[]) => onChange({ ...value, education });
    const setQualifications = (qualifications: Qualification[]) => onChange({ ...value, qualifications });
    const updateEducation = (i: number, patch: Partial<Education>) =>
        setEducation(value.education.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
    const updateQualification = (i: number, patch: Partial<Qualification>) =>
        setQualifications(value.qualifications.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));

    const levelOptions = options.educationLevels.map((l) => ({ value: l.value, label: t(l.label) }));

    return (
        <div className="space-y-10">
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <SectionTitle>{t('Education')}</SectionTitle>
                    {!readOnly && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => setEducation([
                                ...value.education,
                                { id: null, key: newKey(), degree_level: 'V', institution: null, field_of_study: null },
                            ])}
                        >
                            <Plus className="h-4 w-4" />
                            {t('Add education')}
                        </Button>
                    )}
                </div>

                {value.education.length === 0 && <p className="text-sm text-muted-foreground">{t('No education entered.')}</p>}

                {value.education.map((ed, i) => {
                    const err = (key: keyof Education) => errors[`competences.education.${i}.${key}`];
                    return (
                        <div key={ed.id ?? ed.key} className="grid gap-4 rounded-lg border p-4 sm:grid-cols-[1.5fr_1.5fr_1.5fr_auto] sm:items-end">
                            <Field label={t('Education level')} error={err('degree_level')} htmlFor={`edu_${i}_level`}>
                                <OptionSelect
                                    id={`edu_${i}_level`}
                                    value={ed.degree_level}
                                    onChange={(v) => v && updateEducation(i, { degree_level: v })}
                                    options={levelOptions}
                                    allowEmpty={false}
                                    disabled={readOnly}
                                />
                            </Field>
                            <Field label={t('Institution')} error={err('institution')} htmlFor={`edu_${i}_institution`}>
                                <TextInput id={`edu_${i}_institution`} value={ed.institution} onChange={(v) => updateEducation(i, { institution: v })} disabled={readOnly} />
                            </Field>
                            <Field label={t('Field of study')} error={err('field_of_study')} htmlFor={`edu_${i}_field`}>
                                <TextInput id={`edu_${i}_field`} value={ed.field_of_study} onChange={(v) => updateEducation(i, { field_of_study: v })} disabled={readOnly} />
                            </Field>
                            {!readOnly && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive"
                                    title={t('Remove')}
                                    onClick={() => setEducation(value.education.filter((_, idx) => idx !== i))}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    );
                })}
            </section>

            <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <SectionTitle>{t('Licenses, certificates and training')}</SectionTitle>
                    {!readOnly && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => setQualifications([
                                {
                                    id: null, key: newKey(), title: '', issuer: null, issued_at: null,
                                    expires_at: null, notes: null, attachment: null, file: null, remove_file: false,
                                },
                                ...value.qualifications,
                            ])}
                        >
                            <Plus className="h-4 w-4" />
                            {t('Add certificate')}
                        </Button>
                    )}
                </div>

                {value.qualifications.length === 0 && <p className="text-sm text-muted-foreground">{t('No certificates entered.')}</p>}

                {value.qualifications.map((q, i) => {
                    const err = (key: string) => errors[`competences.qualifications.${i}.${key}`];
                    const id = (key: string) => `qual_${i}_${key}`;
                    return (
                        <Card key={q.id ?? q.key}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="font-medium">{q.title || t('New certificate')}</span>
                                    <ExpiryBadge validTo={q.expires_at} warningDays={options.expiryWarningDays} />
                                </div>
                                {!readOnly && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="text-destructive hover:text-destructive"
                                        title={t('Remove')}
                                        onClick={() => setQualifications(value.qualifications.filter((_, idx) => idx !== i))}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <Field label={t('Title')} error={err('title')} htmlFor={id('title')} className="lg:col-span-2">
                                        <TextInput id={id('title')} value={q.title} onChange={(v) => updateQualification(i, { title: v ?? '' })} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('Issuer')} error={err('issuer')} htmlFor={id('issuer')} className="lg:col-span-2">
                                        <TextInput id={id('issuer')} value={q.issuer} onChange={(v) => updateQualification(i, { issuer: v })} disabled={readOnly} />
                                    </Field>
                                    <Field label={t('Issued on')} error={err('issued_at')}>
                                        <DatePicker value={q.issued_at} onChange={(v) => updateQualification(i, { issued_at: v || null })} disabled={readOnly} fromYear={1970} />
                                    </Field>
                                    <Field label={t('Valid until')} error={err('expires_at')}>
                                        <DatePicker
                                            value={q.expires_at}
                                            onChange={(v) => updateQualification(i, { expires_at: v || null })}
                                            placeholder={t('Indefinite')}
                                            disabled={readOnly}
                                        />
                                    </Field>
                                    <Field label={t('Notes')} error={err('notes')} htmlFor={id('notes')} className="lg:col-span-2">
                                        <TextInput id={id('notes')} value={q.notes} onChange={(v) => updateQualification(i, { notes: v })} disabled={readOnly} />
                                    </Field>
                                </div>
                                <Field label={t('Attachment')}>
                                    <FileField
                                        value={q}
                                        onChange={(patch) => updateQualification(i, patch)}
                                        readOnly={readOnly}
                                        error={err('file')}
                                    />
                                </Field>
                            </CardContent>
                        </Card>
                    );
                })}
            </section>
        </div>
    );
}
