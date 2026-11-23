import { differenceInYears } from 'date-fns';
import { Plus, Star, Trash2 } from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { DatePicker } from '@/Components/ui/date-picker';
import { Switch } from '@/Components/ui/switch';
import { useTranslation } from '@/lib/i18n';
import { Field, SectionTitle, TextInput } from './Field';
import { newKey } from '../utils';
import type { Child, EmergencyContact, FamilySection, TabProps } from '../types';

export default function FamilyTab({ value, onChange, errors, readOnly }: TabProps<FamilySection>) {
    const { t } = useTranslation();

    const setContacts = (emergency_contacts: EmergencyContact[]) => onChange({ ...value, emergency_contacts });
    const setChildren = (children: Child[]) => onChange({ ...value, children });
    const updateContact = (i: number, patch: Partial<EmergencyContact>) =>
        setContacts(value.emergency_contacts.map((c, idx) => {
            if (idx === i) return { ...c, ...patch };
            // Le en kontakt je lahko glavni.
            return patch.is_primary ? { ...c, is_primary: false } : c;
        }));
    const updateChild = (i: number, patch: Partial<Child>) =>
        setChildren(value.children.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

    const removeButton = (onClick: () => void) => !readOnly && (
        <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive" title={t('Remove')} onClick={onClick}>
            <Trash2 className="h-4 w-4" />
        </Button>
    );

    return (
        <div className="space-y-10">
            <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <SectionTitle>{t('Emergency contacts')}</SectionTitle>
                    {!readOnly && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => setContacts([
                                ...value.emergency_contacts,
                                { id: null, key: newKey(), full_name: '', relation: null, phone: '', is_primary: value.emergency_contacts.length === 0 },
                            ])}
                        >
                            <Plus className="h-4 w-4" />
                            {t('Add contact')}
                        </Button>
                    )}
                </div>

                {value.emergency_contacts.length === 0 && <p className="text-sm text-muted-foreground">{t('No emergency contacts entered.')}</p>}

                {value.emergency_contacts.map((c, i) => {
                    const err = (key: string) => errors[`family.emergency_contacts.${i}.${key}`];
                    const id = (key: string) => `contact_${i}_${key}`;
                    return (
                        <div key={c.id ?? c.key} className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto_auto] lg:items-end">
                            <Field label={t('Full name')} error={err('full_name')} htmlFor={id('name')}>
                                <TextInput id={id('name')} value={c.full_name} onChange={(v) => updateContact(i, { full_name: v ?? '' })} disabled={readOnly} />
                            </Field>
                            <Field label={t('Relation')} error={err('relation')} htmlFor={id('relation')}>
                                <TextInput id={id('relation')} value={c.relation} onChange={(v) => updateContact(i, { relation: v })} placeholder={t('e.g. spouse')} disabled={readOnly} />
                            </Field>
                            <Field label={t('Phone')} error={err('phone')} htmlFor={id('phone')}>
                                <TextInput id={id('phone')} type="tel" value={c.phone} onChange={(v) => updateContact(i, { phone: v ?? '' })} disabled={readOnly} />
                            </Field>
                            <Field label={t('Primary')} error={err('is_primary')} htmlFor={id('primary')}>
                                <div className="flex h-9 items-center gap-2">
                                    <Switch id={id('primary')} checked={c.is_primary} onCheckedChange={(v) => updateContact(i, { is_primary: v })} disabled={readOnly} />
                                    {c.is_primary && <Star className="h-4 w-4 fill-primary text-primary" />}
                                </div>
                            </Field>
                            {removeButton(() => setContacts(value.emergency_contacts.filter((_, idx) => idx !== i)))}
                        </div>
                    );
                })}
            </section>

            <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <SectionTitle>{t('Children')}</SectionTitle>
                    {!readOnly && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => setChildren([...value.children, { id: null, key: newKey(), full_name: '', birth_date: null }])}
                        >
                            <Plus className="h-4 w-4" />
                            {t('Add child')}
                        </Button>
                    )}
                </div>

                {value.children.length === 0 && <p className="text-sm text-muted-foreground">{t('No children entered.')}</p>}

                {value.children.map((c, i) => {
                    const err = (key: string) => errors[`family.children.${i}.${key}`];
                    const age = c.birth_date ? differenceInYears(new Date(), new Date(c.birth_date)) : null;
                    return (
                        <div key={c.id ?? c.key} className="grid gap-4 rounded-lg border p-4 sm:grid-cols-[2fr_1fr_auto_auto] sm:items-end">
                            <Field label={t('Full name')} error={err('full_name')} htmlFor={`child_${i}_name`}>
                                <TextInput id={`child_${i}_name`} value={c.full_name} onChange={(v) => updateChild(i, { full_name: v ?? '' })} disabled={readOnly} />
                            </Field>
                            <Field label={t('Date of birth')} error={err('birth_date')}>
                                <DatePicker
                                    value={c.birth_date}
                                    onChange={(v) => updateChild(i, { birth_date: v || null })}
                                    fromYear={1970}
                                    toYear={new Date().getFullYear()}
                                    disabled={readOnly}
                                />
                            </Field>
                            <div className="flex h-9 items-center">
                                {age !== null && <Badge variant="outline">{t(':years years', { years: String(age) })}</Badge>}
                            </div>
                            {removeButton(() => setChildren(value.children.filter((_, idx) => idx !== i)))}
                        </div>
                    );
                })}
            </section>
        </div>
    );
}
