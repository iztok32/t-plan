import { useForm } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { Textarea } from '@/Components/ui/textarea';
import { Badge } from '@/Components/ui/badge';
import { Separator } from '@/Components/ui/separator';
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
import { User, Briefcase, Phone, FileText, Check, X } from 'lucide-react';
import { DatePicker } from '@/Components/ui/date-picker';
import { Employee } from '@/types';

interface Codebook { id: number; name: string; }

interface Props {
    employee?: Employee;
    departments: Codebook[];
    jobTitles: Codebook[];
    onClose: () => void;
}

const EMPLOYMENT_TYPES = [
    { value: 'full_time', label: 'Polni delovni čas' },
    { value: 'part_time', label: 'Skrajšan delovni čas' },
    { value: 'contract', label: 'Podjemna pogodba' },
    { value: 'temporary', label: 'Začasna zaposlitev' },
    { value: 'other', label: 'Drugo' },
];

function FieldRow({ children }: { children: React.ReactNode }) {
    return <div className="grid grid-cols-2 gap-4">{children}</div>;
}

function Field({ id, label, error, full, children }: {
    id: string;
    label: string;
    error?: string;
    full?: boolean;
    children: React.ReactNode;
}) {
    return (
        <div className={`flex flex-col gap-1.5 ${full ? 'col-span-2' : ''}`}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}

export default function EmployeeForm({ employee, departments, jobTitles, onClose }: Props) {
    const { t } = useTranslation();

    const { data, setData, post, put, errors, processing } = useForm({
        employee_number: employee?.employee_number ?? '',
        first_name: employee?.first_name ?? '',
        last_name: employee?.last_name ?? '',
        gender: employee?.gender ?? '',
        date_of_birth: employee?.date_of_birth ?? '',
        place_of_birth: employee?.place_of_birth ?? '',
        emso: employee?.emso ?? '',
        tax_number: employee?.tax_number ?? '',
        email: employee?.email ?? '',
        phone: employee?.phone ?? '',
        address: employee?.address ?? '',
        city: employee?.city ?? '',
        postal_code: employee?.postal_code ?? '',
        country: employee?.country ?? 'Slovenija',
        department_id: employee?.department_id?.toString() ?? '',
        job_title_id: employee?.job_title_id?.toString() ?? '',
        employment_type: employee?.employment_type ?? 'full_time',
        employment_start_date: employee?.employment_start_date ?? '',
        employment_end_date: employee?.employment_end_date ?? '',
        notes: employee?.notes ?? '',
        is_active: employee?.is_active ?? true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (employee) {
            put(route('employee-list.update', employee.id), {
                onSuccess: onClose,
            });
        } else {
            post(route('employee-list.store'), {
                onSuccess: onClose,
            });
        }
    };

    const displayName = [data.first_name, data.last_name].filter(Boolean).join(' ') || t('New Employee');
    const displayEmploymentType = EMPLOYMENT_TYPES.find(et => et.value === data.employment_type)?.label ?? '';
    const displayDepartment = departments.find(d => d.id.toString() === data.department_id)?.name ?? '';
    const displayJobTitle   = jobTitles.find(j => j.id.toString() === data.job_title_id)?.name ?? '';

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">

            {/* Header — osnovni podatki nad zavihki */}
            <div className="px-6 pt-5 pb-4 border-b bg-muted/30">
                {/* Vrstica 1: ime + številka + status */}
                <div className="flex items-center gap-3 mb-2">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-base shrink-0">
                        {(data.first_name || data.last_name)
                            ? (data.first_name[0] ?? data.last_name[0]).toUpperCase()
                            : '?'}
                    </div>
                    <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-semibold leading-tight truncate">{displayName}</h2>
                        <p className="text-sm text-muted-foreground font-mono">
                            {data.employee_number || t('Auto-generated if empty')}
                        </p>
                    </div>
                    {data.is_active ? (
                        <Badge variant="default" className="gap-1 shrink-0">
                            <Check className="h-3 w-3" />{t('Active')}
                        </Badge>
                    ) : (
                        <Badge variant="secondary" className="gap-1 shrink-0">
                            <X className="h-3 w-3" />{t('Inactive')}
                        </Badge>
                    )}
                </div>
                {/* Vrstica 2: oddelek + delovno mesto + vrsta zaposlitve */}
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground pl-13">
                    <span className="flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5 shrink-0" />
                        {displayJobTitle || <em>{t('Job Title')}</em>}
                    </span>
                    <span className="text-border">·</span>
                    <span>{displayDepartment || <em>{t('Department')}</em>}</span>
                    <span className="text-border">·</span>
                    <span>{t(displayEmploymentType)}</span>
                </div>
            </div>

            {/* Zavihki */}
            <Tabs defaultValue="personal" className="flex flex-col flex-1 min-h-0">
                <div className="px-6 pt-3 border-b">
                    <TabsList className="h-9">
                        <TabsTrigger value="personal" className="gap-2 text-xs">
                            <User className="h-3.5 w-3.5" />{t('Personal Data')}
                        </TabsTrigger>
                        <TabsTrigger value="contact" className="gap-2 text-xs">
                            <Phone className="h-3.5 w-3.5" />{t('Contact')}
                        </TabsTrigger>
                        <TabsTrigger value="employment" className="gap-2 text-xs">
                            <Briefcase className="h-3.5 w-3.5" />{t('Employment')}
                        </TabsTrigger>
                        <TabsTrigger value="other" className="gap-2 text-xs">
                            <FileText className="h-3.5 w-3.5" />{t('Other')}
                        </TabsTrigger>
                    </TabsList>
                </div>

                {/* Osebni podatki */}
                <TabsContent value="personal" className="flex-1 overflow-y-auto px-6 py-5 m-0">
                    <div className="space-y-4 max-w-2xl">
                        <FieldRow>
                            <Field id="first_name" label={t('First Name')} error={errors.first_name}>
                                <Input id="first_name" value={data.first_name}
                                    onChange={e => setData('first_name', e.target.value)} required />
                            </Field>
                            <Field id="last_name" label={t('Last Name')} error={errors.last_name}>
                                <Input id="last_name" value={data.last_name}
                                    onChange={e => setData('last_name', e.target.value)} required />
                            </Field>
                        </FieldRow>

                        <FieldRow>
                            <Field id="gender" label={t('Gender')} error={errors.gender}>
                                <Select value={data.gender} onValueChange={v => setData('gender', v)}>
                                    <SelectTrigger id="gender">
                                        <SelectValue placeholder={t('Select...')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="m">{t('Male')}</SelectItem>
                                        <SelectItem value="f">{t('Female')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field id="date_of_birth" label={t('Date of Birth')} error={errors.date_of_birth}>
                                <div className="w-fit">
                                    <DatePicker
                                        value={data.date_of_birth}
                                        onChange={v => setData('date_of_birth', v)}
                                        fromYear={1940}
                                        toYear={new Date().getFullYear()}
                                    />
                                </div>
                            </Field>
                        </FieldRow>

                        <Field id="place_of_birth" label={t('Place of Birth')} error={errors.place_of_birth}>
                            <Input id="place_of_birth" value={data.place_of_birth}
                                onChange={e => setData('place_of_birth', e.target.value)} />
                        </Field>

                        <Separator />

                        <FieldRow>
                            <Field id="emso" label={t('EMŠO')} error={errors.emso}>
                                <Input id="emso" value={data.emso} maxLength={13}
                                    onChange={e => setData('emso', e.target.value)}
                                    placeholder="1234567890123" />
                            </Field>
                            <Field id="tax_number" label={t('Tax Number')} error={errors.tax_number}>
                                <Input id="tax_number" value={data.tax_number}
                                    onChange={e => setData('tax_number', e.target.value)} />
                            </Field>
                        </FieldRow>
                    </div>
                </TabsContent>

                {/* Kontakt */}
                <TabsContent value="contact" className="flex-1 overflow-y-auto px-6 py-5 m-0">
                    <div className="space-y-4 max-w-2xl">
                        <FieldRow>
                            <Field id="email" label={t('Email')} error={errors.email}>
                                <Input id="email" type="email" value={data.email}
                                    onChange={e => setData('email', e.target.value)} />
                            </Field>
                            <Field id="phone" label={t('Phone')} error={errors.phone}>
                                <Input id="phone" type="tel" value={data.phone}
                                    onChange={e => setData('phone', e.target.value)}
                                    placeholder="+386 XX XXX XXX" />
                            </Field>
                        </FieldRow>

                        <Field id="address" label={t('Address')} error={errors.address}>
                            <Input id="address" value={data.address}
                                onChange={e => setData('address', e.target.value)} />
                        </Field>

                        <FieldRow>
                            <Field id="postal_code" label={t('Postal Code')} error={errors.postal_code}>
                                <Input id="postal_code" value={data.postal_code}
                                    onChange={e => setData('postal_code', e.target.value)} />
                            </Field>
                            <Field id="city" label={t('City')} error={errors.city}>
                                <Input id="city" value={data.city}
                                    onChange={e => setData('city', e.target.value)} />
                            </Field>
                        </FieldRow>

                        <Field id="country" label={t('Country')} error={errors.country}>
                            <Input id="country" value={data.country}
                                onChange={e => setData('country', e.target.value)} />
                        </Field>
                    </div>
                </TabsContent>

                {/* Zaposlitev */}
                <TabsContent value="employment" className="flex-1 overflow-y-auto px-6 py-5 m-0">
                    <div className="space-y-4 max-w-2xl">
                        <FieldRow>
                            <Field id="department_id" label={t('Department')} error={errors.department_id}>
                                <Select value={data.department_id} onValueChange={v => setData('department_id', v)}>
                                    <SelectTrigger id="department_id">
                                        <SelectValue placeholder={t('Select...')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {departments.map(d => (
                                            <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>
                            <Field id="job_title_id" label={t('Job Title')} error={errors.job_title_id}>
                                <Select value={data.job_title_id} onValueChange={v => setData('job_title_id', v)}>
                                    <SelectTrigger id="job_title_id">
                                        <SelectValue placeholder={t('Select...')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {jobTitles.map(j => (
                                            <SelectItem key={j.id} value={j.id.toString()}>{j.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>
                        </FieldRow>

                        <Field id="employee_number" label={t('Employee Number')} error={errors.employee_number}>
                            <Input id="employee_number" value={data.employee_number}
                                onChange={e => setData('employee_number', e.target.value)}
                                placeholder={t('Auto-generated if empty')} />
                        </Field>

                        <Field id="employment_type" label={t('Employment Type')} error={errors.employment_type}>
                            <Select value={data.employment_type} onValueChange={v => setData('employment_type', v)}>
                                <SelectTrigger id="employment_type">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {EMPLOYMENT_TYPES.map(opt => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {t(opt.label)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>

                        <FieldRow>
                            <Field id="employment_start_date" label={t('Employment Start')} error={errors.employment_start_date}>
                                <div className="w-fit">
                                    <DatePicker
                                        value={data.employment_start_date}
                                        onChange={v => setData('employment_start_date', v)}
                                        fromYear={1990}
                                        toYear={new Date().getFullYear() + 1}
                                    />
                                </div>
                            </Field>
                            <Field id="employment_end_date" label={t('Employment End')} error={errors.employment_end_date}>
                                <div className="w-fit">
                                    <DatePicker
                                        value={data.employment_end_date}
                                        onChange={v => setData('employment_end_date', v)}
                                        fromYear={1990}
                                        toYear={new Date().getFullYear() + 5}
                                    />
                                </div>
                            </Field>
                        </FieldRow>
                    </div>
                </TabsContent>

                {/* Ostalo */}
                <TabsContent value="other" className="flex-1 overflow-y-auto px-6 py-5 m-0">
                    <div className="space-y-4 max-w-2xl">
                        <Field id="notes" label={t('Notes')} error={errors.notes}>
                            <Textarea id="notes" value={data.notes} rows={5}
                                onChange={e => setData('notes', e.target.value)} />
                        </Field>

                        <div className="flex items-center space-x-2 pt-1">
                            <Checkbox id="is_active" checked={data.is_active}
                                onCheckedChange={checked => setData('is_active', !!checked)} />
                            <Label htmlFor="is_active" className="cursor-pointer">{t('Active')}</Label>
                        </div>
                    </div>
                </TabsContent>
            </Tabs>

            {/* Footer z gumbi */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-background shrink-0">
                <Button type="button" variant="ghost" onClick={onClose}>
                    {t('Cancel')}
                </Button>
                <Button type="submit" disabled={processing}>
                    {employee ? t('Update') : t('Create')}
                </Button>
            </div>
        </form>
    );
}
