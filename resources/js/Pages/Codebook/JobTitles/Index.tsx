import CodebookPage, { CodebookEntry } from '@/Pages/Codebook/_shared/CodebookPage';
import { useTranslation } from '@/lib/i18n';

interface Props {
    jobTitles: CodebookEntry[];
}

export default function Index({ jobTitles }: Props) {
    const { t } = useTranslation();
    return (
        <CodebookPage
            title={t('Job Titles')}
            entries={jobTitles}
            routePrefix="codebook-job-titles"
            permissionPrefix="codebook-job-titles"
        />
    );
}
