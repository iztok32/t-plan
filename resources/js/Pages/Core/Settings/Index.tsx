import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';
import { Input } from '@/Components/ui/input';
import { Switch } from '@/Components/ui/switch';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/Components/ui/tabs';
import { FormEvent } from 'react';

type SettingValue = string | number | boolean;

interface SettingParameter {
    key: string;
    param_key: string;
    type: 'string' | 'integer' | 'float' | 'boolean' | 'select';
    default: unknown;
    label: string;
    description?: string;
    options?: Record<string, string>;
    value: unknown;
}

interface SettingsGroup {
    group: string;
    label: string;
    description?: string;
    parameters: SettingParameter[];
}

interface Props {
    groups: SettingsGroup[];
}

interface GroupFormData {
    [key: string]: Record<string, SettingValue>;
}

function GroupForm({ group }: { group: SettingsGroup }) {
    const { t } = useTranslation();
    const initialValues = Object.fromEntries(group.parameters.map(p => [p.param_key, p.value])) as Record<string, SettingValue>;
    const { data, setData, put, processing, recentlySuccessful, errors } = useForm<GroupFormData>({ values: initialValues });

    const updateValue = (paramKey: string, value: SettingValue) => {
        setData('values', { ...data.values, [paramKey]: value });
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put(route('settings-parameters.update', group.group), { preserveScroll: true });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t(group.label)}</CardTitle>
                {group.description && <CardDescription>{t(group.description)}</CardDescription>}
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="space-y-5">
                    {group.parameters.map(param => (
                        <div key={param.key} className="flex flex-col gap-1.5 max-w-md">
                            <Label htmlFor={param.key}>{t(param.label)}</Label>

                            {param.type === 'boolean' && (
                                <Switch
                                    id={param.key}
                                    checked={!!data.values[param.param_key]}
                                    onCheckedChange={v => updateValue(param.param_key, v)}
                                />
                            )}

                            {param.type === 'select' && (
                                <Select
                                    value={String(data.values[param.param_key] ?? '')}
                                    onValueChange={v => updateValue(param.param_key, v)}
                                >
                                    <SelectTrigger id={param.key}><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(param.options ?? {}).map(([value, label]) => (
                                            <SelectItem key={value} value={value}>{label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            {(param.type === 'integer' || param.type === 'float') && (
                                <Input
                                    id={param.key}
                                    type="number"
                                    step={param.type === 'float' ? 'any' : 1}
                                    value={String(data.values[param.param_key] ?? '')}
                                    onChange={e => updateValue(param.param_key, e.target.value)}
                                    className="max-w-xs"
                                />
                            )}

                            {param.type === 'string' && (
                                <Input
                                    id={param.key}
                                    value={String(data.values[param.param_key] ?? '')}
                                    onChange={e => updateValue(param.param_key, e.target.value)}
                                />
                            )}

                            {(errors as Record<string, string>)[`values.${param.param_key}`] && (
                                <p className="text-xs text-destructive">{(errors as Record<string, string>)[`values.${param.param_key}`]}</p>
                            )}

                            {param.description && (
                                <p className="text-xs text-muted-foreground">{t(param.description)}</p>
                            )}
                        </div>
                    ))}

                    <div className="flex items-center gap-3 pt-2">
                        <Button type="submit" disabled={processing}>{t('Save')}</Button>
                        {recentlySuccessful && <span className="text-sm text-muted-foreground">{t('Shranjeno.')}</span>}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

export default function Index({ groups }: Props) {
    const { t } = useTranslation();

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Parametri')}
                </h2>
            }
        >
            <Head title={t('Parametri')} />

            <div className="space-y-4">
                {groups.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('No entries found.')}</p>
                ) : (
                    <Tabs defaultValue={groups[0]?.group} className="w-full">
                        <TabsList>
                            {groups.map(g => (
                                <TabsTrigger key={g.group} value={g.group}>{t(g.label)}</TabsTrigger>
                            ))}
                        </TabsList>
                        {groups.map(g => (
                            <TabsContent key={g.group} value={g.group} className="mt-4">
                                <GroupForm group={g} />
                            </TabsContent>
                        ))}
                    </Tabs>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
