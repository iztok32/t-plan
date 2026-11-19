import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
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
import { Plus, Edit2, Trash2, Search, Check, X } from 'lucide-react';
import { PageProps } from '@/types';

export interface CodebookEntry {
    id: number;
    name: string;
    description?: string | null;
    is_active: boolean;
    deleted_at?: string | null;
    employees_count?: number;
}

interface Props {
    title: string;
    entries: CodebookEntry[];
    routePrefix: string;         // npr. 'codebook-departments'
    permissionPrefix: string;    // npr. 'codebook-departments'
    countLabel?: string;         // naslov stolpca s številom uporab (privzeto 'Employees')
}

export default function CodebookPage({ title, entries, routePrefix, permissionPrefix, countLabel }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];

    const canCreate = perms.includes(`${permissionPrefix}.create`);
    const canEdit   = perms.includes(`${permissionPrefix}.edit`);
    const canDelete = perms.includes(`${permissionPrefix}.delete`);

    const [isSheetOpen, setIsSheetOpen]     = useState(false);
    const [editing, setEditing]             = useState<CodebookEntry | undefined>();
    const [deleteId, setDeleteId]           = useState<number | null>(null);
    const [search, setSearch]               = useState('');

    const { data, setData, post, put, errors, processing, reset } = useForm({
        name: '',
        description: '',
        is_active: true,
    });

    const openCreate = () => {
        reset();
        setData({ name: '', description: '', is_active: true });
        setEditing(undefined);
        setIsSheetOpen(true);
    };

    const openEdit = (entry: CodebookEntry) => {
        setData({
            name: entry.name,
            description: entry.description ?? '',
            is_active: entry.is_active,
        });
        setEditing(entry);
        setIsSheetOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(route(`${routePrefix}.update`, editing.id), {
                onSuccess: () => { setIsSheetOpen(false); reset(); },
            });
        } else {
            post(route(`${routePrefix}.store`), {
                onSuccess: () => { setIsSheetOpen(false); reset(); },
            });
        }
    };

    const confirmDelete = () => {
        if (deleteId) {
            router.delete(route(`${routePrefix}.destroy`, deleteId), {
                onSuccess: () => setDeleteId(null),
            });
        }
    };

    const filtered = entries.filter(e =>
        e.name.toLowerCase().includes(search.toLowerCase()) ||
        (e.description ?? '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {title}
                </h2>
            }
        >
            <Head title={title} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{title}</CardTitle>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('Search...')}
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="pl-8 w-56"
                                />
                            </div>
                            {canCreate && (
                                <Button onClick={openCreate} size="sm" className="gap-2">
                                    <Plus className="h-4 w-4" />
                                    {t('Add')}
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('Name')}</TableHead>
                                    <TableHead>{t('Description')}</TableHead>
                                    <TableHead className="w-24 text-center">{countLabel ?? t('Employees')}</TableHead>
                                    <TableHead className="w-24">{t('Status')}</TableHead>
                                    <TableHead className="text-right w-24">{t('Actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.length > 0 ? filtered.map(entry => (
                                    <TableRow key={entry.id} className={!entry.is_active ? 'opacity-60' : ''}>
                                        <TableCell className="font-medium">{entry.name}</TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {entry.description || <span className="italic">—</span>}
                                        </TableCell>
                                        <TableCell className="text-center text-sm">
                                            {entry.employees_count ?? 0}
                                        </TableCell>
                                        <TableCell>
                                            {entry.is_active ? (
                                                <Badge variant="default" className="gap-1">
                                                    <Check className="h-3 w-3" />{t('Active')}
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary" className="gap-1">
                                                    <X className="h-3 w-3" />{t('Inactive')}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                {canEdit && (
                                                    <Button variant="ghost" size="icon" onClick={() => openEdit(entry)} title={t('Edit')}>
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {canDelete && (
                                                    <Button variant="ghost" size="icon"
                                                        onClick={() => setDeleteId(entry.id)}
                                                        className="text-destructive hover:text-destructive"
                                                        title={t('Delete')}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                                            {t('No entries found.')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            {/* Add / Edit sheet */}
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>{editing ? t('Edit') : t('Add')}: {title}</SheetTitle>
                        <SheetDescription>
                            {editing ? t('Update entry information.') : t('Create a new entry.')}
                        </SheetDescription>
                    </SheetHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 mt-6">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="cb_name">{t('Name')} *</Label>
                            <Input id="cb_name" value={data.name}
                                onChange={e => setData('name', e.target.value)} required />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="cb_description">{t('Description')}</Label>
                            <Input id="cb_description" value={data.description}
                                onChange={e => setData('description', e.target.value)} />
                            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <Checkbox id="cb_active" checked={data.is_active}
                                onCheckedChange={v => setData('is_active', !!v)} />
                            <Label htmlFor="cb_active" className="cursor-pointer">{t('Active')}</Label>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Button type="button" variant="ghost" onClick={() => setIsSheetOpen(false)}>
                                {t('Cancel')}
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {editing ? t('Update') : t('Create')}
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
                            {t('The entry will be soft-deleted and can be restored later.')}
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
