import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { Badge } from '@/Components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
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
import { Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { PageProps, AttendanceIntervalType } from '@/types';

interface Props {
    types: AttendanceIntervalType[];
}

export default function Index({ types }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];

    const canCreate = perms.includes('attendance-interval-types.create');
    const canEdit = perms.includes('attendance-interval-types.edit');
    const canDelete = perms.includes('attendance-interval-types.delete');

    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [editing, setEditing] = useState<AttendanceIntervalType | undefined>();
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [dependsOnAnother, setDependsOnAnother] = useState(false);

    const { data, setData, post, put, errors, processing, reset } = useForm({
        name: '',
        depends_on_id: '',
        is_primary: false,
        is_active: true,
    });

    const openCreate = () => {
        reset();
        setData({ name: '', depends_on_id: '', is_primary: false, is_active: true });
        setDependsOnAnother(false);
        setEditing(undefined);
        setIsSheetOpen(true);
    };

    const openEdit = (type: AttendanceIntervalType) => {
        setData({
            name: type.name,
            depends_on_id: type.depends_on_id ? type.depends_on_id.toString() : '',
            is_primary: type.is_primary,
            is_active: type.is_active,
        });
        setDependsOnAnother(!!type.depends_on_id);
        setEditing(type);
        setIsSheetOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(route('attendance-interval-types.update', editing.id), {
                onSuccess: () => { setIsSheetOpen(false); reset(); },
            });
        } else {
            post(route('attendance-interval-types.store'), {
                onSuccess: () => { setIsSheetOpen(false); reset(); },
            });
        }
    };

    const confirmDelete = () => {
        if (deleteId) {
            router.delete(route('attendance-interval-types.destroy', deleteId), {
                onSuccess: () => setDeleteId(null),
            });
        }
    };

    const selectableTypes = types.filter(tp => tp.id !== editing?.id && !tp.deleted_at);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Tipi intervalov')}
                </h2>
            }
        >
            <Head title={t('Tipi intervalov')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{t('Tipi intervalov')}</CardTitle>
                        {canCreate && (
                            <Button onClick={openCreate} size="sm" className="gap-2">
                                <Plus className="h-4 w-4" />
                                {t('Add')}
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('Naziv')}</TableHead>
                                    <TableHead className="w-24">{t('Glavni')}</TableHead>
                                    <TableHead>{t('Odvisen od')}</TableHead>
                                    <TableHead className="w-24">{t('Status')}</TableHead>
                                    <TableHead className="text-right w-24">{t('Actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {types.length > 0 ? types.map(type => (
                                    <TableRow key={type.id} className={!type.is_active || type.deleted_at ? 'opacity-60' : ''}>
                                        <TableCell className="font-medium">{type.name}</TableCell>
                                        <TableCell>
                                            {type.is_primary && (
                                                <Badge variant="outline">{t('Glavni')}</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {type.depends_on_name || <span className="italic">—</span>}
                                        </TableCell>
                                        <TableCell>
                                            {type.is_active ? (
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
                                                    <Button variant="ghost" size="icon" onClick={() => openEdit(type)} title={t('Edit')}>
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {canDelete && (
                                                    <Button variant="ghost" size="icon"
                                                        onClick={() => setDeleteId(type.id)}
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

            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>{editing ? t('Edit') : t('Add')}: {t('Tip intervala')}</SheetTitle>
                        <SheetDescription>
                            {editing ? t('Update entry information.') : t('Create a new entry.')}
                        </SheetDescription>
                    </SheetHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 mt-6">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="ait_name">{t('Naziv')} *</Label>
                            <Input id="ait_name" value={data.name}
                                onChange={e => setData('name', e.target.value)} required />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <Checkbox id="ait_primary" checked={data.is_primary}
                                disabled={dependsOnAnother}
                                onCheckedChange={v => setData('is_primary', !!v)} />
                            <Label htmlFor="ait_primary" className="cursor-pointer">
                                {t('Glavni interval')}
                            </Label>
                        </div>
                        <p className="text-xs text-muted-foreground -mt-2">
                            {t('Glavni interval ne more biti odvisen od drugega. Ostali tipi se lahko sklicujejo nanj kot pogoj za prijavo.')}
                        </p>
                        {errors.is_primary && <p className="text-xs text-destructive">{errors.is_primary}</p>}

                        <div className="flex items-center gap-2 pt-1">
                            <Checkbox id="ait_depends" checked={dependsOnAnother}
                                disabled={data.is_primary}
                                onCheckedChange={v => {
                                    setDependsOnAnother(!!v);
                                    if (!v) setData('depends_on_id', '');
                                }} />
                            <Label htmlFor="ait_depends" className="cursor-pointer">
                                {t('Odvisen od drugega intervala')}
                            </Label>
                        </div>

                        {dependsOnAnother && (
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="ait_depends_on_id">{t('Interval, od katerega je odvisen')} *</Label>
                                <Select value={data.depends_on_id}
                                    onValueChange={v => setData('depends_on_id', v)}>
                                    <SelectTrigger id="ait_depends_on_id"><SelectValue placeholder={t('Select...')} /></SelectTrigger>
                                    <SelectContent>
                                        {selectableTypes.map(tp => (
                                            <SelectItem key={tp.id} value={tp.id.toString()}>{tp.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.depends_on_id && <p className="text-xs text-destructive">{errors.depends_on_id}</p>}
                            </div>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                            <Checkbox id="ait_active" checked={data.is_active}
                                onCheckedChange={v => setData('is_active', !!v)} />
                            <Label htmlFor="ait_active" className="cursor-pointer">{t('Active')}</Label>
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
