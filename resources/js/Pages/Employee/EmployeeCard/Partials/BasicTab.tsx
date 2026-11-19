import { Textarea } from '@/Components/ui/textarea';
import { Switch } from '@/Components/ui/switch';
import { useTranslation } from '@/lib/i18n';
import { Field, OptionSelect, SectionTitle, TextInput } from './Field';
import type { BasicSection, TabProps } from '../types';

export default function BasicTab({ value, onChange, errors, readOnly, options }: TabProps<BasicSection>) {
    const { t } = useTranslation();
    const set = <K extends keyof BasicSection>(key: K, v: BasicSection[K]) => onChange({ ...value, [key]: v });
    const err = (key: keyof BasicSection) => errors[`basic.${key}`];
    const toId = (v: string | null) => (v === null ? null : Number(v));

    return (
        <div className="space-y-8">
            <section className="space-y-4">
                <SectionTitle>{t('Employee')}</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label={t('First name')} error={err('first_name')} htmlFor="first_name">
                        <TextInput id="first_name" value={value.first_name} onChange={(v) => set('first_name', v ?? '')} disabled={readOnly} />
                    </Field>
                    <Field label={t('Last name')} error={err('last_name')} htmlFor="last_name">
                        <TextInput id="last_name" value={value.last_name} onChange={(v) => set('last_name', v ?? '')} disabled={readOnly} />
                    </Field>
                    <Field label={t('Employee number')} error={err('employee_number')} htmlFor="employee_number">
                        <TextInput id="employee_number" value={value.employee_number} onChange={(v) => set('employee_number', v ?? '')} disabled={readOnly} />
                    </Field>
                    <Field label={t('Gender')} error={err('gender')} htmlFor="gender">
                        <OptionSelect
                            id="gender"
                            value={value.gender}
                            onChange={(v) => set('gender', v as BasicSection['gender'])}
                            options={[{ value: 'm', label: t('Male') }, { value: 'f', label: t('Female') }]}
                            disabled={readOnly}
                        />
                    </Field>
                </div>
                <div className="flex items-center gap-3">
                    <Switch id="is_active" checked={value.is_active} onCheckedChange={(v) => set('is_active', v)} disabled={readOnly} />
                    <label htmlFor="is_active" className="text-sm">{t('Active employee')}</label>
                </div>
            </section>

            <section className="space-y-4">
                <SectionTitle>{t('Organization')}</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('Department')} error={err('department_id')} htmlFor="department_id">
                        <OptionSelect
                            id="department_id"
                            value={value.department_id}
                            onChange={(v) => set('department_id', toId(v))}
                            options={options.departments.map((d) => ({ value: String(d.id), label: d.name }))}
                            disabled={readOnly}
                        />
                    </Field>
                    <Field label={t('Job Title')} error={err('job_title_id')} htmlFor="job_title_id">
                        <OptionSelect
                            id="job_title_id"
                            value={value.job_title_id}
                            onChange={(v) => set('job_title_id', toId(v))}
                            options={options.jobTitles.map((j) => ({ value: String(j.id), label: j.name }))}
                            disabled={readOnly}
                        />
                    </Field>
                </div>
            </section>

            <section className="space-y-4">
                <SectionTitle>{t('Contact')}</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field label={t('Email')} error={err('email')} htmlFor="email">
                        <TextInput id="email" type="email" value={value.email} onChange={(v) => set('email', v)} disabled={readOnly} />
                    </Field>
                    <Field label={t('Phone')} error={err('phone')} htmlFor="phone">
                        <TextInput id="phone" type="tel" value={value.phone} onChange={(v) => set('phone', v)} disabled={readOnly} />
                    </Field>
                    <Field label={t('Work phone')} error={err('work_phone')} htmlFor="work_phone">
                        <TextInput id="work_phone" type="tel" value={value.work_phone} onChange={(v) => set('work_phone', v)} disabled={readOnly} />
                    </Field>
                </div>
            </section>

            <section className="space-y-4">
                <SectionTitle>{t('Notes')}</SectionTitle>
                <Field label={t('Notes')} error={err('notes')} htmlFor="notes">
                    <Textarea
                        id="notes"
                        rows={4}
                        value={value.notes ?? ''}
                        onChange={(e) => set('notes', e.target.value || null)}
                        disabled={readOnly}
                    />
                </Field>
            </section>
        </div>
    );
}
