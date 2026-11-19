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

export interface CardSections {
    basic: BasicSection;
    personal?: PersonalSection;
    contracts?: Contract[];
}

export type SectionKey = keyof CardSections;

export interface SectionPermission { view: boolean; edit: boolean; }

export interface CardOptions {
    departments: Option[];
    jobTitles: Option[];
    countries: CountryOption[];
    contractTypes: { value: ContractType; label: string }[];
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

export interface TabProps<T> {
    value: T;
    onChange: (value: T) => void;
    errors: CardErrors;
    readOnly: boolean;
    options: CardOptions;
}
