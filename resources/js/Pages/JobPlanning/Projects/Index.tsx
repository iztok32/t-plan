import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Checkbox } from '@/Components/ui/checkbox';
import { Badge } from '@/Components/ui/badge';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/Components/ui/sheet';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Plus, Edit2, Trash2, Lock } from 'lucide-react';
import { PageProps, Project } from '@/types';

interface Props {
    projects: Project[];
}

export default function Index({ projects }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];

    const canCreate = perms.includes('job-planning-projects.create');
    const canEdit   = perms.includes('job-planning-projects.edit');
    const canDelete = perms.includes('job-planning-projects.delete');

    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | undefined>();
    const [deleteId, setDeleteId] = useState<number | null>(null);

    const { data, setData, post, put, errors, processing, reset } = useForm({
        name:        '',
        description: '',
        is_active:   true,
    });

    const openCreate = () => {
        reset();
        setEditingProject(undefined);
        setIsSheetOpen(true);
    };

    const openEdit = (project: Project) => {
        setData({
            name:        project.name,
            description: project.description ?? '',
            is_active:   project.is_active,
        });
        setEditingProject(project);
        setIsSheetOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingProject) {
            put(route('job-planning-projects.update', editingProject.id), {
                onSuccess: () => setIsSheetOpen(false),
            });
        } else {
            post(route('job-planning-projects.store'), {
                onSuccess: () => setIsSheetOpen(false),
            });
        }
    };

    const confirmDelete = () => {
        if (deleteId) {
            router.delete(route('job-planning-projects.destroy', deleteId), {
                onSuccess: () => setDeleteId(null),
            });
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Projects')}
                </h2>
            }
        >
            <Head title={t('Projects')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{t('Projects')}</CardTitle>
                        {canCreate && (
                            <Button onClick={openCreate} size="sm" className="gap-2">
                                <Plus className="h-4 w-4" />
                                {t('Add Project')}
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b text-xs text-muted-foreground">
                                        <th className="px-4 py-2.5 text-left font-medium">{t('Name')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Description')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Tasks')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Status')}</th>
                                        <th className="px-4 py-2.5 text-right font-medium">{t('Actions')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {projects.map(project => (
                                        <tr key={project.id} className={`border-b transition-colors hover:bg-muted/40 ${project.deleted_at ? 'opacity-50' : ''}`}>
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center gap-2">
                                                    {project.is_system && (
                                                        <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" title={t('System project — cannot be deleted')} />
                                                    )}
                                                    <span className="text-sm font-medium">{project.name}</span>
                                                </div>
                                            </td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground max-w-xs truncate">
                                                {project.description ?? '—'}
                                            </td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground">
                                                {project.tasks_count ?? 0}
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                {project.is_active ? (
                                                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                                                        {t('Active')}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                        {t('Inactive')}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-1">
                                                    {canEdit && (
                                                        <Button variant="ghost" size="icon" className="h-7 w-7"
                                                            onClick={() => openEdit(project)}>
                                                            <Edit2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                    {canDelete && !project.is_system && (
                                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                                                            onClick={() => setDeleteId(project.id)}>
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {projects.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="py-12 text-center text-muted-foreground text-sm">
                                                {t('No projects yet.')}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Add / Edit sheet */}
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>
                            {editingProject ? t('Edit Project') : t('Add Project')}
                        </SheetTitle>
                        <SheetDescription>
                            {editingProject ? t('Update project information.') : t('Create a new project.')}
                        </SheetDescription>
                    </SheetHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 mt-6">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="name">{t('Name')} *</Label>
                            <Input id="name" value={data.name}
                                onChange={e => setData('name', e.target.value)} required />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="description">{t('Description')}</Label>
                            <Textarea id="description" value={data.description} rows={3}
                                onChange={e => setData('description', e.target.value)} />
                            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
                        </div>

                        <div className="flex items-center gap-2">
                            <Checkbox id="is_active" checked={data.is_active}
                                onCheckedChange={v => setData('is_active', !!v)} />
                            <Label htmlFor="is_active" className="cursor-pointer">{t('Active')}</Label>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Button type="button" variant="ghost" onClick={() => setIsSheetOpen(false)}>
                                {t('Cancel')}
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {editingProject ? t('Update') : t('Create')}
                            </Button>
                        </div>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Delete dialog */}
            <Dialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('Confirm Delete')}</DialogTitle>
                        <DialogDescription>
                            {t('The project will be deleted. Tasks assigned to it will not be deleted.')}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setDeleteId(null)}>{t('Cancel')}</Button>
                        <Button variant="destructive" onClick={confirmDelete}>{t('Delete')}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
