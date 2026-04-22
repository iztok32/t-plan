import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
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
import { Plus, Edit2, Trash2, Search, Check, X, UserX } from 'lucide-react';
import { PageProps } from '@/types';
import { Employee } from '@/types';
import EmployeeForm from './Partials/EmployeeForm';

interface Codebook { id: number; name: string; }

interface Props {
    employees: Employee[];
    showInactive: boolean;
    departments: Codebook[];
    jobTitles: Codebook[];
}

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
    full_time: 'Polni delovni čas',
    part_time: 'Skrajšan delovni čas',
    contract: 'Podjemna pogodba',
    temporary: 'Začasna zaposlitev',
    other: 'Drugo',
};

export default function Index({ employees, showInactive, departments, jobTitles }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const userPermissions = auth.user?.permissions || [];

    const canCreate = userPermissions.includes('employee-list.create');
    const canEdit = userPermissions.includes('employee-list.edit');
    const canDelete = userPermissions.includes('employee-list.delete');

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<Employee | undefined>(undefined);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [employeeToDelete, setEmployeeToDelete] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const handleCreate = () => {
        setEditingEmployee(undefined);
        setIsFormOpen(true);
    };

    const handleEdit = (employee: Employee) => {
        setEditingEmployee(employee);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setEditingEmployee(undefined);
    };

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
        const q = searchQuery.toLowerCase();
        return (
            e.full_name.toLowerCase().includes(q) ||
            e.employee_number.toLowerCase().includes(q) ||
            (e.department ?? '').toLowerCase().includes(q) ||
            (e.job_title ?? '').toLowerCase().includes(q) ||
            (e.email ?? '').toLowerCase().includes(q)
        );
    });

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Employee List')}
                </h2>
            }
        >
            <Head title={t('Employee List')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{t('Employees')}</CardTitle>
                        <div className="flex items-center gap-2">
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
                            {canCreate && (
                                <Button onClick={handleCreate} size="sm" className="gap-2">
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
                                    <TableHead>{t('Employment Type')}</TableHead>
                                    <TableHead>{t('Phone')}</TableHead>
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
                                                <div className="font-medium">{employee.full_name}</div>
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
                                            <TableCell>
                                                <Badge variant="outline" className="text-xs whitespace-nowrap">
                                                    {t(EMPLOYMENT_TYPE_LABELS[employee.employment_type] ?? employee.employment_type)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {employee.phone ?? <span className="text-muted-foreground">—</span>}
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
                                                    {canEdit && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleEdit(employee)}
                                                            title={t('Edit Employee')}
                                                        >
                                                            <Edit2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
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
                                        <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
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

            {/* Full-screen form dialog */}
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-5xl w-full h-[92vh] flex flex-col p-0 gap-0">
                    <EmployeeForm
                        employee={editingEmployee}
                        departments={departments}
                        jobTitles={jobTitles}
                        onClose={handleCloseForm}
                    />
                </DialogContent>
            </Dialog>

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
