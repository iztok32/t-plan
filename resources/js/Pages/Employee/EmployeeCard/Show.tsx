import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, Briefcase, FileText, Globe, GraduationCap, History, IdCard, Save, Undo2, User, Users } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import { useTranslation } from '@/lib/i18n';
import BasicTab from './Partials/BasicTab';
import PersonalTab from './Partials/PersonalTab';
import ContractsTab from './Partials/ContractsTab';
import CompetencesTab from './Partials/CompetencesTab';
import DocumentsTab from './Partials/DocumentsTab';
import FamilyTab from './Partials/FamilyTab';
import PermitsTab from './Partials/PermitsTab';
import HistoryTab from './Partials/HistoryTab';
import { MISSING_HINTS, SECTION_LABELS } from './sections';
import type {
    CardEmployee,
    CardErrors,
    CardOptions,
    CardSections,
    HistoryEntry,
    SectionKey,
    SectionPermission,
} from './types';

interface Props {
    employee: CardEmployee;
    sections: CardSections;
    permissions: Record<SectionKey, SectionPermission>;
    options: CardOptions;
    /** Obvezni sklopi, ki niso izpolnjeni. */
    missing: string[];
    /** Naloži se šele ob odprtju zavihka Zgodovina. */
    history?: HistoryEntry[];
}

const HISTORY_TAB = 'history';

const TABS: { key: SectionKey; icon: typeof User }[] = [
    { key: 'basic', icon: User },
    { key: 'personal', icon: IdCard },
    { key: 'contracts', icon: Briefcase },
    { key: 'competences', icon: GraduationCap },
    { key: 'documents', icon: FileText },
    { key: 'family', icon: Users },
    { key: 'permits', icon: Globe },
];

/** Primerjava brez polj, ki služijo le prikazu (ključ novih zapisov); datoteke po imenu in velikosti. */
const serialize = (value: unknown) =>
    JSON.stringify(value, (k, v) => {
        if (k === 'key') return undefined;
        if (v instanceof File) return `file:${v.name}:${v.size}:${v.lastModified}`;
        return v;
    });

export default function Show({ employee, sections, permissions, options, missing, history }: Props) {
    const { t } = useTranslation();
    const [baseline, setBaseline] = useState<CardSections>(sections);
    const [activeTab, setActiveTab] = useState<string>('basic');

    const changeTab = (tab: string) => {
        setActiveTab(tab);
        if (tab === HISTORY_TAB) {
            router.reload({ only: ['history'] });
        }
    };
    const form = useForm<CardSections>(structuredClone(sections));
    const errors = form.errors as CardErrors;

    const visibleTabs = TABS.filter((tab) => permissions[tab.key].view && form.data[tab.key] !== undefined);

    const dirtySections = useMemo(
        () => visibleTabs
            .map((tab) => tab.key)
            .filter((key) => permissions[key].edit && serialize(form.data[key]) !== serialize(baseline[key])),
        [form.data, baseline],
    );
    const isDirty = dirtySections.length > 0;
    const sectionHasErrors = (key: SectionKey) => Object.keys(errors).some((e) => e === key || e.startsWith(`${key}.`));

    // Opozorilo pred zapuščanjem strani z neshranjenimi spremembami
    useEffect(() => {
        if (!isDirty) return;
        const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
        const removeInertiaListener = router.on('before', (event) => {
            const visit = event.detail.visit;
            const isPartialReload = visit.only.length > 0;
            if (visit.method === 'get' && !isPartialReload && !window.confirm(t('You have unsaved changes. Leave without saving?'))) {
                event.preventDefault();
            }
        });
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            removeInertiaListener();
        };
    }, [isDirty]);

    const setSection = <K extends SectionKey>(key: K, value: CardSections[K]) =>
        form.setData((prev) => ({ ...prev, [key]: value }));

    const save = () => {
        // Pri prilogah Inertia pošlje multipart/form-data, ki ga Laravel sprejme le prek POST,
        // zato metodo PUT podamo z _method. _sections pove, kateri sklopi so poslani.
        form.transform((data) => {
            const payload: Record<string, unknown> = { _method: 'put', _sections: dirtySections };
            dirtySections.forEach((key) => {
                payload[key] = data[key];
            });
            return payload as unknown as CardSections;
        });
        form.post(route('employee-list.update', employee.id), {
            preserveScroll: true,
            onSuccess: (page) => {
                const fresh = (page.props as unknown as Props).sections;
                setBaseline(fresh);
                form.setDefaults(structuredClone(fresh));
                form.setData(structuredClone(fresh));
            },
            onError: (errs) => {
                const firstWithError = visibleTabs.find((tab) =>
                    Object.keys(errs).some((e) => e.startsWith(`${tab.key}.`) || e === tab.key),
                );
                if (firstWithError) changeTab(firstWithError.key);
            },
        });
    };

    const discard = () => {
        form.setData(structuredClone(baseline));
        form.clearErrors();
    };

    const initials = employee.full_name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight">{t('Employee card')}</h2>
            }
        >
            <Head title={`${employee.full_name} – ${t('Employee card')}`} />

            <div className="space-y-4">
                <Button variant="ghost" size="sm" className="gap-2 -ml-2" asChild>
                    <Link href={route('employee-list.index')}>
                        <ArrowLeft className="h-4 w-4" />
                        {t('Employee List')}
                    </Link>
                </Button>

                <Card>
                    <CardContent className="flex flex-wrap items-center gap-4 py-5">
                        <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-semibold shrink-0">
                            {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-semibold truncate">{employee.full_name}</h1>
                                <Badge variant={employee.is_active ? 'default' : 'secondary'}>
                                    {employee.is_active ? t('Active') : t('Inactive')}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                <span className="font-mono">{employee.employee_number}</span>
                                {[employee.job_title_name, employee.department_name].filter(Boolean).map((v) => ` · ${v}`)}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {missing.length > 0 && (
                    <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>{t('Required information is missing')}</AlertTitle>
                        <AlertDescription>
                            <ul className="list-disc pl-4">
                                {missing.map((section) => (
                                    <li key={section}>
                                        <button type="button" className="hover:underline" onClick={() => changeTab(section)}>
                                            {t(SECTION_LABELS[section])}
                                        </button>
                                        {MISSING_HINTS[section] && <span className="text-muted-foreground">: {t(MISSING_HINTS[section])}</span>}
                                    </li>
                                ))}
                            </ul>
                        </AlertDescription>
                    </Alert>
                )}

                <Tabs value={activeTab} onValueChange={changeTab}>
                    <TabsList className="flex-wrap h-auto">
                        {visibleTabs.map(({ key, icon: Icon }) => (
                            <TabsTrigger key={key} value={key} className="gap-2">
                                <Icon className="h-4 w-4" />
                                {t(SECTION_LABELS[key])}
                                {sectionHasErrors(key) ? (
                                    <span className="h-2 w-2 rounded-full bg-destructive" aria-label={t('Contains errors')} />
                                ) : dirtySections.includes(key) ? (
                                    <span className="h-2 w-2 rounded-full bg-primary" aria-label={t('Unsaved changes')} />
                                ) : missing.includes(key) ? (
                                    <AlertTriangle className="h-3.5 w-3.5 text-destructive" aria-label={t('Required information is missing')} />
                                ) : null}
                            </TabsTrigger>
                        ))}
                        <TabsTrigger value={HISTORY_TAB} className="gap-2">
                            <History className="h-4 w-4" />
                            {t('History')}
                        </TabsTrigger>
                    </TabsList>

                    <Card className="mt-2">
                        <CardContent className="py-6">
                            <TabsContent value="basic" className="mt-0">
                                <BasicTab
                                    value={form.data.basic}
                                    onChange={(v) => setSection('basic', v)}
                                    errors={errors}
                                    readOnly={!permissions.basic.edit}
                                    options={options}
                                />
                            </TabsContent>
                            {form.data.personal && (
                                <TabsContent value="personal" className="mt-0">
                                    <PersonalTab
                                        value={form.data.personal}
                                        onChange={(v) => setSection('personal', v)}
                                        errors={errors}
                                        readOnly={!permissions.personal.edit}
                                        options={options}
                                    />
                                </TabsContent>
                            )}
                            {form.data.contracts && (
                                <TabsContent value="contracts" className="mt-0">
                                    <ContractsTab
                                        value={form.data.contracts}
                                        onChange={(v) => setSection('contracts', v)}
                                        errors={errors}
                                        readOnly={!permissions.contracts.edit}
                                        options={options}
                                    />
                                </TabsContent>
                            )}
                            {form.data.competences && (
                                <TabsContent value="competences" className="mt-0">
                                    <CompetencesTab
                                        value={form.data.competences}
                                        onChange={(v) => setSection('competences', v)}
                                        errors={errors}
                                        readOnly={!permissions.competences.edit}
                                        options={options}
                                    />
                                </TabsContent>
                            )}
                            {form.data.documents && (
                                <TabsContent value="documents" className="mt-0">
                                    <DocumentsTab
                                        value={form.data.documents}
                                        onChange={(v) => setSection('documents', v)}
                                        errors={errors}
                                        readOnly={!permissions.documents.edit}
                                        options={options}
                                    />
                                </TabsContent>
                            )}
                            {form.data.family && (
                                <TabsContent value="family" className="mt-0">
                                    <FamilyTab
                                        value={form.data.family}
                                        onChange={(v) => setSection('family', v)}
                                        errors={errors}
                                        readOnly={!permissions.family.edit}
                                        options={options}
                                    />
                                </TabsContent>
                            )}
                            {form.data.permits && (
                                <TabsContent value="permits" className="mt-0">
                                    <PermitsTab
                                        value={form.data.permits}
                                        onChange={(v) => setSection('permits', v)}
                                        errors={errors}
                                        readOnly={!permissions.permits.edit}
                                        options={options}
                                    />
                                </TabsContent>
                            )}
                            <TabsContent value={HISTORY_TAB} className="mt-0">
                                <HistoryTab entries={history} options={options} />
                            </TabsContent>
                        </CardContent>
                    </Card>
                </Tabs>

                {/* Skupno shranjevanje vseh spremenjenih sklopov */}
                {isDirty && (
                    <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background/95 px-4 py-3 shadow-lg backdrop-blur">
                        <p className="text-sm text-muted-foreground">
                            {t('Unsaved changes')}:{' '}
                            <span className="text-foreground">
                                {dirtySections.map((key) => t(SECTION_LABELS[key])).join(', ')}
                            </span>
                        </p>
                        <div className="flex gap-2">
                            <Button type="button" variant="ghost" className="gap-2" onClick={discard} disabled={form.processing}>
                                <Undo2 className="h-4 w-4" />
                                {t('Discard')}
                            </Button>
                            <Button type="button" className="gap-2" onClick={save} disabled={form.processing}>
                                <Save className="h-4 w-4" />
                                {form.processing ? t('Saving...') : t('Save')}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
