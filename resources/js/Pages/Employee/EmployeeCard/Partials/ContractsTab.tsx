import { differenceInCalendarDays, format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { DatePicker } from '@/Components/ui/date-picker';
import { useTranslation } from '@/lib/i18n';
import { Field, NumberInput, OptionSelect, TextInput } from './Field';
import type { Contract, TabProps } from '../types';

/** Opozorilo, ko do konca pogodbe ostane manj kot toliko dni. */
const EXPIRY_WARNING_DAYS = 30;

function ContractStatus({ contract }: { contract: Contract }) {
    const { t } = useTranslation();
    const today = new Date();
    const start = new Date(contract.start_date);

    if (differenceInCalendarDays(start, today) > 0) {
        return <Badge variant="outline">{t('Future')}</Badge>;
    }
    if (!contract.end_date) {
        return <Badge>{t('Valid')}</Badge>;
    }
    const daysLeft = differenceInCalendarDays(new Date(contract.end_date), today);
    if (daysLeft < 0) {
        return <Badge variant="secondary">{t('Expired')}</Badge>;
    }
    if (daysLeft <= EXPIRY_WARNING_DAYS) {
        return <Badge variant="destructive">{t('Expires in :days days', { days: String(daysLeft) })}</Badge>;
    }
    return <Badge>{t('Valid')}</Badge>;
}

export default function ContractsTab({ value, onChange, errors, readOnly, options }: TabProps<Contract[]>) {
    const { t } = useTranslation();

    const update = (index: number, patch: Partial<Contract>) =>
        onChange(value.map((c, i) => (i === index ? { ...c, ...patch } : c)));

    const add = () =>
        onChange([
            {
                id: null,
                key: crypto.randomUUID(),
                type: 'indefinite',
                contract_number: null,
                start_date: format(new Date(), 'yyyy-MM-dd'),
                end_date: null,
                probation_end_date: null,
                notice_period_days: null,
                daily_hours: 8,
                weekly_hours: 40,
                notes: null,
            },
            ...value,
        ]);

    const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

    const typeOptions = options.contractTypes.map((ct) => ({ value: ct.value, label: t(ct.label) }));

    return (
        <div className="space-y-4">
            {!readOnly && (
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={add}>
                    <Plus className="h-4 w-4" />
                    {t('Add contract')}
                </Button>
            )}

            {value.length === 0 && (
                <p className="text-sm text-muted-foreground py-6">{t('No contracts entered.')}</p>
            )}

            {value.map((contract, i) => {
                const err = (key: keyof Contract) => errors[`contracts.${i}.${key}`];
                const id = (key: string) => `contract_${i}_${key}`;

                return (
                    <Card key={contract.id ?? contract.key}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <div className="flex items-center gap-3">
                                <span className="font-medium">
                                    {typeOptions.find((o) => o.value === contract.type)?.label}
                                    {contract.contract_number && <span className="text-muted-foreground"> · {contract.contract_number}</span>}
                                </span>
                                <ContractStatus contract={contract} />
                            </div>
                            {!readOnly && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => remove(i)}
                                    title={t('Remove contract')}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <Field label={t('Contract type')} error={err('type')} htmlFor={id('type')}>
                                    <OptionSelect
                                        id={id('type')}
                                        value={contract.type}
                                        onChange={(v) => v && update(i, { type: v as Contract['type'] })}
                                        options={typeOptions}
                                        allowEmpty={false}
                                        disabled={readOnly}
                                    />
                                </Field>
                                <Field label={t('Contract number')} error={err('contract_number')} htmlFor={id('number')}>
                                    <TextInput id={id('number')} value={contract.contract_number} onChange={(v) => update(i, { contract_number: v })} disabled={readOnly} />
                                </Field>
                                <Field label={t('Start date')} error={err('start_date')}>
                                    <DatePicker
                                        value={contract.start_date}
                                        onChange={(v) => update(i, { start_date: v })}
                                        clearable={false}
                                        disabled={readOnly}
                                    />
                                </Field>
                                <Field label={t('End date')} error={err('end_date')}>
                                    <DatePicker
                                        value={contract.end_date}
                                        onChange={(v) => update(i, { end_date: v || null })}
                                        placeholder={contract.type === 'fixed_term' ? t('Required') : t('Indefinite')}
                                        disabled={readOnly}
                                    />
                                </Field>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <Field label={t('End of probation')} error={err('probation_end_date')}>
                                    <DatePicker
                                        value={contract.probation_end_date}
                                        onChange={(v) => update(i, { probation_end_date: v || null })}
                                        placeholder={t('No probation')}
                                        disabled={readOnly}
                                    />
                                </Field>
                                <Field label={t('Notice period (days)')} error={err('notice_period_days')} htmlFor={id('notice')}>
                                    <NumberInput id={id('notice')} value={contract.notice_period_days} onChange={(v) => update(i, { notice_period_days: v })} step="1" min={0} disabled={readOnly} />
                                </Field>
                                <Field label={t('Daily hours')} error={err('daily_hours')} htmlFor={id('daily')}>
                                    <NumberInput id={id('daily')} value={contract.daily_hours} onChange={(v) => update(i, { daily_hours: v })} step="0.5" min={0} max={24} disabled={readOnly} />
                                </Field>
                                <Field label={t('Weekly hours')} error={err('weekly_hours')} htmlFor={id('weekly')}>
                                    <NumberInput id={id('weekly')} value={contract.weekly_hours} onChange={(v) => update(i, { weekly_hours: v })} step="0.5" min={0} max={168} disabled={readOnly} />
                                </Field>
                            </div>
                            <Field label={t('Notes')} error={err('notes')} htmlFor={id('notes')}>
                                <TextInput id={id('notes')} value={contract.notes} onChange={(v) => update(i, { notes: v })} disabled={readOnly} />
                            </Field>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
