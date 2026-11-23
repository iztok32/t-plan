import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Plus, Edit2, Trash2, Search, Check, X, UserX, AlertTriangle, Clock, FileWarning } from 'lucide-react';
import { SECTION_LABELS } from '@/Pages/Employee/EmployeeCard/sections';
import { PageProps } from '@/types';
import { Employee } from '@/types';
import CreateEmployeeDialog from './Partials/CreateEmployeeDialog';

interface Codebook { id: number; name: string; }

interface Props {
    employees: Employee[];
    showInactive: boolean;
    canViewContracts: boolean;
    departments: Codebook[];
    jobTitles: Codebook[];
}

const CONTRACT_TYPE_LABELS: Record<string, string> = {
    indefinite: 'Indefinite term',
    fixed_term: 'Fixed term',
    student: 'Student work',
    service: 'Service contract',
    agency: 'Agency work',
    retiree: 'Retiree work',
};

export default function Index({ employees, showInactive, canViewContracts, departments, jobTitles }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const userPermissions = auth.user?.permissions || [];

    const canCreate = userPermissions.includes('employee-list.create');
    const canDelete = userPermissions.includes('employee-list.delete');

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [employeeToDelete, setEmployeeToDelete] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [onlyIncomplete, setOnlyIncomplete] = useState(false);
    const incompleteCount = employees.filter((e) => e.missing.length > 0).length;

    const handleDelete = (id: number) => {
        setEmployeeToDelete(id);
        setIsDeleteDialogOpen(true);
    };

    const confirmDelete = () => {
        if (employeeToDelete) {
            router.delete(route('employee-list.destroy', employeeToDelete), {
                onSuccess: () => {
                    setIsDeleteDialogOpen(false);
                    setEmployeeToDelete(null);
                },
            });
        }
    };

    const toggleShowInactive = () => {
        router.get(route('employee-list.index'), { show_inactive: !showInactive ? '1' : '0' }, {
            preserveState: true,
            replace: true,
        });
    };

    const filteredEmployees = employees.filter((e) => {
        if (onlyIncomplete && e.missing.length === 0) return false;
        const q = searchQuery.toLowerCase();
        return (
            e.full_name.toLowerCase().includes(q) ||
            e.employee_number.toLowerCase().includes(q) ||
            (e.department_name ?? '').toLowerCase().includes(q) ||
            (e.job_title_name ?? '').toLowerCase().includes(q) ||
            (e.email ?? '').toLowerCase().includes(q)
        );
    });

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight">
                    {t('Employee List')}
                </h2>
            }
        >
            <Head title={t('Employee List')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-4">
                        <CardTitle>{t('Employees')}</CardTitle>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('Search employees...')}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-8 w-64"
                                />
                            </div>
                            <Button
                                variant={showInactive ? 'secondary' : 'outline'}
                                size="sm"
                                className="gap-2"
                                onClick={toggleShowInactive}
                                title={t('Show inactive employees')}
                            >
                                <UserX className="h-4 w-4" />
                                {t('Inactive')}
                            </Button>
                            <Button
                                variant={onlyIncomplete ? 'secondary' : 'outline'}
                                size="sm"
                                className="gap-2"
                                onClick={() => setOnlyIncomplete(!onlyIncomplete)}
                                title={t('Show only employees with missing required information')}
                            >
                                <FileWarning className="h-4 w-4" />
                                {t('Incomplete')}
                                <Badge variant={incompleteCount > 0 ? 'destructive' : 'secondary'} className="px-1.5">{incompleteCount}</Badge>
                            </Button>
                            {canCreate && (
                                <Button onClick={() => setIsCreateOpen(true)} size="sm" className="gap-2">
                                    <Plus className="h-4 w-4" />
                                    {t('Add Employee')}
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-28">{t('Number')}</TableHead>
                                    <TableHead>{t('Name')}</TableHead>
                                    <TableHead>{t('Department')}</TableHead>
                                    <TableHead>{t('Job Title')}</TableHead>
                                    {canViewContracts && <TableHead>{t('Contract type')}</TableHead>}
                                    <TableHead>{t('Phone')}</TableHead>
                                    <TableHead>{t('Alerts')}</TableHead>
                                    <TableHead>{t('Status')}</TableHead>
                                    <TableHead className="text-right">{t('Actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredEmployees.length > 0 ? (
                                    filteredEmployees.map((employee) => (
                                        <TableRow
                                            key={employee.id}
                                            className={!employee.is_active ? 'opacity-60' : ''}
                                        >
                                            <TableCell className="font-mono text-sm text-muted-foreground">
                                                {employee.employee_number}
                                            </TableCell>
                                            <TableCell>
                                                <Link href={route('employee-list.show', employee.id)} className="font-medium hover:underline">
                                                    {employee.full_name}
                                                </Link>
                                                {employee.email && (
                                                    <div className="text-xs text-muted-foreground">{employee.email}</div>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {employee.department_name ?? <span className="text-muted-foreground">—</span>}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {employee.job_title_name ?? <span className="text-muted-foreground">—</span>}
                                            </TableCell>
                                            {canViewContracts && (
                                                <TableCell>
                                                    {employee.contract_type ? (
                                                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                                                            {t(CONTRACT_TYPE_LABELS[employee.contract_type])}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </TableCell>
                                            )}
                                            <TableCell className="text-sm">
                                                {employee.phone ?? <span className="text-muted-foreground">—</span>}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-wrap gap-1">
                                                    {employee.alerts.expired > 0 && (
                                                        <Badge variant="destructive" className="gap-1" title={t('Expired')}>
                                                            <AlertTriangle className="h-3 w-3" />
                                                            {employee.alerts.expired}
                                                        </Badge>
                                                    )}
                                                    {employee.alerts.expiring > 0 && (
                                                        <Badge variant="outline" className="gap-1" title={t('Expiring soon')}>
                                                            <Clock className="h-3 w-3" />
                                                            {employee.alerts.expiring}
                                                        </Badge>
                                                    )}
                                                    {employee.missing.length > 0 && (
                                                        <Badge
                                                            variant="outline"
                                                            className="gap-1 border-destructive text-destructive"
                                                            title={`${t('Required information is missing')}: ${employee.missing.map((s) => t(SECTION_LABELS[s])).join(', ')}`}
                                                        >
                                                            <FileWarning className="h-3 w-3" />
                                                            {employee.missing.length}
                                                        </Badge>
                                                    )}
                                                    {employee.alerts.expired + employee.alerts.expiring + employee.missing.length === 0 && (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {employee.is_active ? (
                                                    <Badge variant="default" className="gap-1">
                                                        <Check className="h-3 w-3" />
                                                        {t('Active')}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="gap-1">
                                                        <X className="h-3 w-3" />
                                                        {t('Inactive')}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <Button variant="ghost" size="icon" asChild title={t('Open employee card')}>
                                                        <Link href={route('employee-list.show', employee.id)}>
                                                            <Edit2 className="h-4 w-4" />
                                                        </Link>
                                                    </Button>
                                                    {canDelete && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleDelete(employee.id)}
                                                            className="text-destructive hover:text-destructive"
                                                            title={t('Delete Employee')}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={canViewContracts ? 9 : 8} className="text-center py-10 text-muted-foreground">
                                            {searchQuery
                                                ? t('No employees match your search.')
                                                : t('No employees found.')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            <CreateEmployeeDialog
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
                departments={departments}
                jobTitles={jobTitles}
            />

            {/* Delete confirmation */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('Confirm Delete')}</DialogTitle>
                        <DialogDescription>
                            {t('The employee will be soft-deleted and can be restored later.')}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>
                            {t('Cancel')}
                        </Button>
                        <Button variant="destructive" onClick={confirmDelete}>
                            {t('Delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
