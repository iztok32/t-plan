import { Switch } from '@/Components/ui/switch';
import { DatePicker } from '@/Components/ui/date-picker';
import { useTranslation } from '@/lib/i18n';
import { Field, OptionSelect, SectionTitle, TextInput } from './Field';
import type { Address, CardErrors, CountryOption, PersonalSection, TabProps } from '../types';

/** Iz veljavnega EMŠO izračuna datum rojstva (YYYY-MM-DD), sicer null. */
function birthDateFromEmso(emso: string | null): string | null {
    if (!emso || !/^\d{13}$/.test(emso)) return null;
    const day = emso.slice(0, 2);
    const month = emso.slice(2, 4);
    const yearPart = Number(emso.slice(4, 7));
    const year = yearPart >= 800 ? 1000 + yearPart : 2000 + yearPart;
    const date = new Date(`${year}-${month}-${day}T00:00:00`);
    return isNaN(date.getTime()) || date.getDate() !== Number(day) ? null : `${year}-${month}-${day}`;
}

function AddressFields({ prefix, value, onChange, errors, readOnly, countries }: {
    prefix: 'permanent_address' | 'temporary_address';
    value: Address;
    onChange: (value: Address) => void;
    errors: CardErrors;
    readOnly: boolean;
    countries: CountryOption[];
}) {
    const { t } = useTranslation();
    const set = <K extends keyof Address>(key: K, v: Address[K]) => onChange({ ...value, [key]: v });
    const err = (key: keyof Address) => errors[`personal.${prefix}.${key}`];

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.5fr_1.5fr]">
            <Field label={t('Address')} error={err('address')} htmlFor={`${prefix}_address`}>
                <TextInput id={`${prefix}_address`} value={value.address} onChange={(v) => set('address', v)} disabled={readOnly} />
            </Field>
            <Field label={t('Postal code')} error={err('postal_code')} htmlFor={`${prefix}_postal_code`}>
                <TextInput id={`${prefix}_postal_code`} value={value.postal_code} onChange={(v) => set('postal_code', v)} disabled={readOnly} />
            </Field>
            <Field label={t('City')} error={err('city')} htmlFor={`${prefix}_city`}>
                <TextInput id={`${prefix}_city`} value={value.city} onChange={(v) => set('city', v)} disabled={readOnly} />
            </Field>
            <Field label={t('Country')} error={err('country_id')} htmlFor={`${prefix}_country_id`}>
                <OptionSelect
                    id={`${prefix}_country_id`}
                    value={value.country_id}
                    onChange={(v) => set('country_id', v === null ? null : Number(v))}
                    options={countries.map((c) => ({ value: String(c.id), label: c.name }))}
                    disabled={readOnly}
                />
            </Field>
        </div>
    );
}

export default function PersonalTab({ value, onChange, errors, readOnly, options }: TabProps<PersonalSection>) {
    const { t } = useTranslation();
    const set = <K extends keyof PersonalSection>(key: K, v: PersonalSection[K]) => onChange({ ...value, [key]: v });
    const err = (key: keyof PersonalSection) => errors[`personal.${key}`];

    const handleEmsoChange = (emso: string | null) => {
        const birthDate = value.date_of_birth ? null : birthDateFromEmso(emso);
        onChange({ ...value, emso, ...(birthDate ? { date_of_birth: birthDate } : {}) });
    };

    return (
        <div className="space-y-8">
            <section className="space-y-4">
                <SectionTitle>{t('Identification')}</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label={t('EMŠO')} error={err('emso')} htmlFor="emso">
                        <TextInput id="emso" inputMode="numeric" maxLength={13} value={value.emso} onChange={handleEmsoChange} disabled={readOnly} />
                    </Field>
                    <Field label={t('Tax number')} error={err('tax_number')} htmlFor="tax_number">
                        <TextInput id="tax_number" inputMode="numeric" maxLength={8} value={value.tax_number} onChange={(v) => set('tax_number', v)} disabled={readOnly} />
                    </Field>
                    <Field label={t('Citizenship')} error={err('citizenship_country_id')} htmlFor="citizenship_country_id">
                        <OptionSelect
                            id="citizenship_country_id"
                            value={value.citizenship_country_id}
                            onChange={(v) => set('citizenship_country_id', v === null ? null : Number(v))}
                            options={options.countries.map((c) => ({ value: String(c.id), label: c.name }))}
                            disabled={readOnly}
                        />
                    </Field>
                    <Field label={t('Date of birth')} error={err('date_of_birth')}>
                        <DatePicker
                            value={value.date_of_birth}
                            onChange={(v) => set('date_of_birth', v || null)}
                            disabled={readOnly}
                            fromYear={1940}
                            toYear={new Date().getFullYear()}
                        />
                    </Field>
                    <Field label={t('Place of birth')} error={err('place_of_birth')} htmlFor="place_of_birth">
                        <TextInput id="place_of_birth" value={value.place_of_birth} onChange={(v) => set('place_of_birth', v)} disabled={readOnly} />
                    </Field>
                </div>
            </section>

            <section className="space-y-4">
                <SectionTitle>{t('Bank account')}</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('IBAN')} error={err('iban')} htmlFor="iban">
                        <TextInput id="iban" value={value.iban} onChange={(v) => set('iban', v)} placeholder="SI56 ..." disabled={readOnly} />
                    </Field>
                    <Field label={t('Bank')} error={err('bank_name')} htmlFor="bank_name">
                        <TextInput id="bank_name" value={value.bank_name} onChange={(v) => set('bank_name', v)} disabled={readOnly} />
                    </Field>
                </div>
            </section>

            <section className="space-y-4">
                <SectionTitle>{t('Permanent address')}</SectionTitle>
                <AddressFields
                    prefix="permanent_address"
                    value={value.permanent_address}
                    onChange={(v) => set('permanent_address', v)}
                    errors={errors}
                    readOnly={readOnly}
                    countries={options.countries}
                />
            </section>

            <section className="space-y-4">
                <div className="flex items-center gap-3">
                    <Switch
                        id="has_temporary_address"
                        checked={value.has_temporary_address}
                        onCheckedChange={(v) => set('has_temporary_address', v)}
                        disabled={readOnly}
                    />
                    <label htmlFor="has_temporary_address" className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        {t('Temporary address')}
                    </label>
                </div>
                {value.has_temporary_address && (
                    <AddressFields
                        prefix="temporary_address"
                        value={value.temporary_address}
                        onChange={(v) => set('temporary_address', v)}
                        errors={errors}
                        readOnly={readOnly}
                        countries={options.countries}
                    />
                )}
            </section>
        </div>
    );
}
