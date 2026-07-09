import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/Components/ui/popover';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/Components/ui/command';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/table';
import { Check, ChevronsUpDown, Users } from 'lucide-react';

interface EmployeeOption {
    id: number;
    full_name: string;
}

interface SummaryRow {
    employee_id: number;
    employee_name: string;
    days_worked: number;
    total_hours: number;
    average_hours_per_day: number;
}

interface Props {
    summary: SummaryRow[];
    employees: EmployeeOption[];
    filters: {
        year: number;
        month: number;
        employee_ids: number[];
    };
}

const MONTH_NAMES = [
    'Januar', 'Februar', 'Marec', 'April', 'Maj', 'Junij',
    'Julij', 'Avgust', 'September', 'Oktober', 'November', 'December',
];

export default function Index({ summary, employees, filters }: Props) {
    const { t } = useTranslation();
    const [month, setMonth] = useState(filters.month.toString());
    const [year, setYear] = useState(filters.year.toString());
    const [employeeIds, setEmployeeIds] = useState<number[]>(filters.employee_ids);
    const [popoverOpen, setPopoverOpen] = useState(false);

    const applyFilters = (next: { month?: string; year?: string; employee_ids?: number[] }) => {
        router.get(route('attendance-monthly-overview.index'), {
            month: next.month ?? month,
            year: next.year ?? year,
            employee_ids: next.employee_ids ?? employeeIds,
        }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const toggleEmployee = (id: number) => {
        const next = employeeIds.includes(id)
            ? employeeIds.filter(e => e !== id)
            : [...employeeIds, id];
        setEmployeeIds(next);
        applyFilters({ employee_ids: next });
    };

    const clearEmployees = () => {
        setEmployeeIds([]);
        applyFilters({ employee_ids: [] });
    };

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 6 }, (_, i) => (currentYear - 3 + i).toString());

    const employeeLabel = employeeIds.length === 0
        ? t('Vsi zaposleni')
        : `${employeeIds.length} ${t('izbranih')}`;

    const openEmployee = (employeeId: number) => {
        router.get(route('attendance-monthly-overview.show', employeeId), { month, year });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Mesečna evidenca')}
                </h2>
            }
        >
            <Head title={t('Mesečna evidenca')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-4">
                        <CardTitle>{t('Mesečna evidenca')}</CardTitle>
                        <div className="flex flex-wrap items-center gap-2">
                            <Select value={month} onValueChange={v => { setMonth(v); applyFilters({ month: v }); }}>
                                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {MONTH_NAMES.map((name, idx) => (
                                        <SelectItem key={idx + 1} value={(idx + 1).toString()}>{name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={year} onValueChange={v => { setYear(v); applyFilters({ year: v }); }}>
                                <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {years.map(y => (
                                        <SelectItem key={y} value={y}>{y}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" role="combobox" className="w-56 justify-between gap-2">
                                        <span className="flex items-center gap-2 truncate">
                                            <Users className="h-4 w-4 shrink-0" />
                                            {employeeLabel}
                                        </span>
                                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-64 p-0" align="end">
                                    <Command>
                                        <CommandInput placeholder={t('Iskanje...')} />
                                        <CommandList>
                                            <CommandEmpty>{t('Ni najdenih zaposlenih.')}</CommandEmpty>
                                            <CommandGroup>
                                                {employees.map(emp => (
                                                    <CommandItem
                                                        key={emp.id}
                                                        onSelect={() => toggleEmployee(emp.id)}
                                                        className="cursor-pointer gap-2"
                                                    >
                                                        <Check className={`h-4 w-4 ${employeeIds.includes(emp.id) ? 'opacity-100' : 'opacity-0'}`} />
                                                        {emp.full_name}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                    {employeeIds.length > 0 && (
                                        <div className="border-t p-2">
                                            <Button variant="ghost" size="sm" className="w-full" onClick={clearEmployees}>
                                                {t('Počisti izbor')}
                                            </Button>
                                        </div>
                                    )}
                                </PopoverContent>
                            </Popover>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('Zaposlen')}</TableHead>
                                    <TableHead className="text-center w-32">{t('Dni dela')}</TableHead>
                                    <TableHead className="text-center w-32">{t('Skupaj ur')}</TableHead>
                                    <TableHead className="text-center w-40">{t('Povprečno ur/dan')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {summary.length > 0 ? summary.map(row => (
                                    <TableRow
                                        key={row.employee_id}
                                        className="cursor-pointer hover:bg-muted/40"
                                        onClick={() => openEmployee(row.employee_id)}
                                    >
                                        <TableCell className="font-medium">{row.employee_name}</TableCell>
                                        <TableCell className="text-center">{row.days_worked}</TableCell>
                                        <TableCell className="text-center">{row.total_hours.toFixed(2)} h</TableCell>
                                        <TableCell className="text-center">{row.average_hours_per_day.toFixed(2)} h</TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                                            {t('Ni podatkov za izbrano obdobje.')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
