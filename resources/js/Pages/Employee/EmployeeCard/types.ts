import type { ContractType } from '@/types';

export interface Option { id: number; name: string; }
export interface CountryOption extends Option { code: string; }

export interface BasicSection {
    employee_number: string;
    first_name: string;
    last_name: string;
    gender: 'm' | 'f' | null;
    email: string | null;
    phone: string | null;
    work_phone: string | null;
    department_id: number | null;
    job_title_id: number | null;
    is_active: boolean;
    notes: string | null;
}

export interface Address {
    address: string | null;
    postal_code: string | null;
    city: string | null;
    country_id: number | null;
}

export interface PersonalSection {
    emso: string | null;
    tax_number: string | null;
    date_of_birth: string | null;
    place_of_birth: string | null;
    citizenship_country_id: number | null;
    iban: string | null;
    bank_name: string | null;
    permanent_address: Address;
    has_temporary_address: boolean;
    temporary_address: Address;
}

export interface Contract {
    id: number | null;
    /** Ključ za React pri novih (še neshranjenih) pogodbah. */
    key?: string;
    type: ContractType;
    contract_number: string | null;
    start_date: string;
    end_date: string | null;
    probation_end_date: string | null;
    notice_period_days: number | null;
    daily_hours: number | null;
    weekly_hours: number | null;
    notes: string | null;
}

export interface Attachment {
    id: number;
    name: string;
    size: number;
    url: string;
}

/** Skupna polja za zapise s prilogo. */
export interface WithAttachment {
    attachment: Attachment | null;
    /** Nova datoteka za nalaganje. */
    file: File | null;
    remove_file: boolean;
}

export interface Education {
    id: number | null;
    key?: string;
    degree_level: string;
    institution: string | null;
    field_of_study: string | null;
}

export interface Qualification extends WithAttachment {
    id: number | null;
    key?: string;
    title: string;
    issuer: string | null;
    issued_at: string | null;
    expires_at: string | null;
    notes: string | null;
}

export interface CompetencesSection {
    education: Education[];
    qualifications: Qualification[];
}

export interface EmployeeDocument extends WithAttachment {
    id: number | null;
    key?: string;
    document_type_id: number | null;
    title: string;
    valid_from: string;
    valid_to: string | null;
    notes: string | null;
}

export interface EmergencyContact {
    id: number | null;
    key?: string;
    full_name: string;
    relation: string | null;
    phone: string;
    is_primary: boolean;
}

export interface Child {
    id: number | null;
    key?: string;
    full_name: string;
    birth_date: string | null;
}

export interface FamilySection {
    emergency_contacts: EmergencyContact[];
    children: Child[];
}

export interface WorkPermit extends WithAttachment {
    id: number | null;
    key?: string;
    type: string;
    number: string | null;
    issued_at: string | null;
    valid_to: string | null;
    notes: string | null;
}

export interface ForeignAssignment extends WithAttachment {
    id: number | null;
    key?: string;
    country_id: number | null;
    from_date: string;
    to_date: string | null;
    a1_number: string | null;
    notes: string | null;
}

export interface PermitsSection {
    work_permits: WorkPermit[];
    assignments: ForeignAssignment[];
}

export interface CardSections {
    basic: BasicSection;
    personal?: PersonalSection;
    contracts?: Contract[];
    competences?: CompetencesSection;
    documents?: EmployeeDocument[];
    family?: FamilySection;
    permits?: PermitsSection;
}

export type SectionKey = keyof CardSections;

export interface SectionPermission { view: boolean; edit: boolean; }

export interface CardOptions {
    departments: Option[];
    jobTitles: Option[];
    countries: CountryOption[];
    contractTypes: { value: ContractType; label: string }[];
    educationLevels: { value: string; label: string }[];
    workPermitTypes: { value: string; label: string }[];
    documentTypes: Option[];
    expiryWarningDays: number;
}

export interface CardEmployee {
    id: number;
    full_name: string;
    employee_number: string;
    is_active: boolean;
    department_name: string | null;
    job_title_name: string | null;
}

export type CardErrors = Record<string, string>;

export interface HistoryEntry {
    id: string;
    date: string;
    user: string | null;
    event: 'created' | 'updated' | 'deleted' | 'restored';
    section: string;
    record: string;
    changes: { field: string; old: unknown; new: unknown }[];
}

export interface TabProps<T> {
    value: T;
    onChange: (value: T) => void;
    errors: CardErrors;
    readOnly: boolean;
    options: CardOptions;
}
