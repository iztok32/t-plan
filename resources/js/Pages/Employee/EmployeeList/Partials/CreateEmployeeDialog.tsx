import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { useTranslation } from '@/lib/i18n';
import { Field, OptionSelect, TextInput } from '@/Pages/Employee/EmployeeCard/Partials/Field';

interface Codebook { id: number; name: string; }

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    departments: Codebook[];
    jobTitles: Codebook[];
}

/** Hitro dodajanje; po shranjevanju se odpre kartica zaposlenega. */
export default function CreateEmployeeDialog({ open, onOpenChange, departments, jobTitles }: Props) {
    const { t } = useTranslation();
    const form = useForm<{
        first_name: string | null;
        last_name: string | null;
        employee_number: string | null;
        department_id: string | null;
        job_title_id: string | null;
    }>({ first_name: null, last_name: null, employee_number: null, department_id: null, job_title_id: null });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(route('employee-list.store'), {
            onSuccess: () => form.reset(),
        });
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) form.clearErrors(); }}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>{t('Add Employee')}</DialogTitle>
                        <DialogDescription>{t('Enter the basic information. You can fill in the rest on the employee card.')}</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label={t('First name')} error={form.errors.first_name} htmlFor="new_first_name">
                            <TextInput id="new_first_name" value={form.data.first_name} onChange={(v) => form.setData('first_name', v)} autoFocus />
                        </Field>
                        <Field label={t('Last name')} error={form.errors.last_name} htmlFor="new_last_name">
                            <TextInput id="new_last_name" value={form.data.last_name} onChange={(v) => form.setData('last_name', v)} />
                        </Field>
                        <Field label={t('Employee number')} error={form.errors.employee_number} htmlFor="new_employee_number" className="sm:col-span-2">
                            <TextInput
                                id="new_employee_number"
                                value={form.data.employee_number}
                                onChange={(v) => form.setData('employee_number', v)}
                                placeholder={t('Generated automatically if left empty')}
                            />
                        </Field>
                        <Field label={t('Department')} error={form.errors.department_id} htmlFor="new_department_id">
                            <OptionSelect
                                id="new_department_id"
                                value={form.data.department_id}
                                onChange={(v) => form.setData('department_id', v)}
                                options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
                            />
                        </Field>
                        <Field label={t('Job Title')} error={form.errors.job_title_id} htmlFor="new_job_title_id">
                            <OptionSelect
                                id="new_job_title_id"
                                value={form.data.job_title_id}
                                onChange={(v) => form.setData('job_title_id', v)}
                                options={jobTitles.map((j) => ({ value: String(j.id), label: j.name }))}
                            />
                        </Field>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t('Cancel')}</Button>
                        <Button type="submit" disabled={form.processing}>{t('Create and open card')}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
