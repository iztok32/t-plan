import { useRef } from 'react';
import { FileText, Paperclip, Upload, X } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { useTranslation } from '@/lib/i18n';
import type { WithAttachment } from '../types';

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx';

function formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Prikaz obstoječe priloge, izbira nove datoteke ali odstranitev. */
export default function FileField({ value, onChange, readOnly, error }: {
    value: WithAttachment;
    onChange: (patch: Partial<WithAttachment>) => void;
    readOnly: boolean;
    error?: string;
}) {
    const { t } = useTranslation();
    const input = useRef<HTMLInputElement>(null);
    const showExisting = value.attachment && !value.file && !value.remove_file;

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
                {value.file && (
                    <span className="inline-flex items-center gap-2 text-sm">
                        <Paperclip className="h-4 w-4 text-muted-foreground" />
                        {value.file.name}
                        <span className="text-muted-foreground">({formatSize(value.file.size)})</span>
                    </span>
                )}
                {showExisting && (
                    <a
                        href={value.attachment!.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                    >
                        <FileText className="h-4 w-4" />
                        {value.attachment!.name}
                        <span className="text-muted-foreground">({formatSize(value.attachment!.size)})</span>
                    </a>
                )}
                {value.remove_file && !value.file && (
                    <span className="text-sm text-muted-foreground line-through">{value.attachment?.name}</span>
                )}
                {!value.file && !value.attachment && (
                    <span className="text-sm text-muted-foreground">{t('No file attached.')}</span>
                )}

                {!readOnly && (
                    <>
                        <input
                            ref={input}
                            type="file"
                            accept={ACCEPT}
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                if (file) onChange({ file, remove_file: false });
                                e.target.value = '';
                            }}
                        />
                        <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => input.current?.click()}>
                            <Upload className="h-4 w-4" />
                            {value.attachment || value.file ? t('Replace file') : t('Attach file')}
                        </Button>
                        {(value.file || showExisting) && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="gap-1 text-destructive hover:text-destructive"
                                onClick={() => onChange(value.file ? { file: null } : { remove_file: true })}
                            >
                                <X className="h-4 w-4" />
                                {t('Remove file')}
                            </Button>
                        )}
                    </>
                )}
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
