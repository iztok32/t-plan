import { Config, RouteParam, RouteName } from 'ziggy-js';

export interface UserConfig {
    theme?: 'light' | 'dark';
    colorTheme?: string;
    language?: string;
    [key: string]: any;
}

export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
    gsm_number?: string;
    avatar?: string;
    permissions?: string[];
    config?: UserConfig;
    unread_notifications_count?: number;
    employee_id?: number | null;
}

export interface ArticleAuthor {
    id: number;
    name: string;
}

export interface ArticleMedia {
    id: number;
    url: string;
    thumb: string;
    name: string;
}

export interface Article {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    content?: string | null;
    status: 'draft' | 'published' | 'archived';
    is_public: boolean;
    published_at?: string | null;
    created_at: string;
    updated_at: string;
    deleted_at?: string | null;
    author: ArticleAuthor;
    featured_image?: string;
    featured_image_thumb?: string;
    gallery: ArticleMedia[];
}

export type TaskStatus = 'draft' | 'open' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Project {
    id: number;
    name: string;
    description?: string | null;
    is_system: boolean;
    is_active: boolean;
    tasks_count?: number;
    deleted_at?: string | null;
}

export interface Task {
    id: number;
    parent_id?: number | null;
    project_id?: number | null;
    project_name?: string | null;
    title: string;
    description?: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    assigned_to?: number | null;
    assignee_name?: string | null;
    created_by?: number | null;
    due_date?: string | null;
    completed_at?: string | null;
    sort_order: number;
    is_active: boolean;
    created_at: string;
    deleted_at?: string | null;
    children?: Task[];
}

export interface Employee {
    id: number;
    employee_number: string;
    first_name: string;
    last_name: string;
    full_name: string;
    gender?: 'm' | 'f' | null;
    date_of_birth?: string | null;
    place_of_birth?: string | null;
    emso?: string | null;
    tax_number?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    postal_code?: string | null;
    country?: string | null;
    department_id?: number | null;
    department_name?: string | null;
    job_title_id?: number | null;
    job_title_name?: string | null;
    employment_type: 'full_time' | 'part_time' | 'contract' | 'temporary' | 'other';
    employment_start_date?: string | null;
    employment_end_date?: string | null;
    notes?: string | null;
    is_active: boolean;
    created_at: string;
    deleted_at?: string | null;
}

export type EquipmentStatus = 'active' | 'inactive' | 'in_repair' | 'decommissioned';

export interface EquipmentCategory {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
}

export interface EquipmentType {
    id: number;
    category_id: number;
    category_name?: string;
    name: string;
    description?: string | null;
    sort_order: number;
    is_active: boolean;
    equipment_count?: number;
    deleted_at?: string | null;
}

export interface EquipmentItem {
    id: number;
    equipment_category_id: number;
    equipment_type_id?: number | null;
    type_name?: string | null;
    name: string;
    registration_number?: string | null;
    serial_number?: string | null;
    manufacturer?: string | null;
    model?: string | null;
    year_of_manufacture?: number | null;
    first_registration_date?: string | null;
    purchase_date?: string | null;
    purchase_price?: number | null;
    status: EquipmentStatus;
    notes?: string | null;
    is_active: boolean;
    created_at: string;
    deleted_at?: string | null;
}

export interface AttendanceIntervalType {
    id: number;
    name: string;
    depends_on_id?: number | null;
    depends_on_name?: string | null;
    is_primary: boolean;
    is_active: boolean;
    deleted_at?: string | null;
}

export interface NavigationItem {
    id: number;
    parent_id?: number | null;
    type: string;
    title_key: string;
    url?: string | null;
    icon?: string | null;
    metadata?: any;
    sort_order: number;
    is_active: boolean;
    permission?: string | null;
    children?: NavigationItem[];
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
    locale: string;
    availableLocales: string[];
    availableColorThemes: string[];
    translations: Record<string, string>;
    navigation: {
        main: NavigationItem[];
        teams: NavigationItem[];
        projects: NavigationItem[];
    };
    flash?: {
        success?: string;
        error?: string;
        warning?: string;
        info?: string;
        permission_denied?: boolean;
    };
};

declare global {
    function route(): { current: (name?: string, params?: any) => boolean };
    function route(
        name: RouteName,
        params?: RouteParam | undefined,
        absolute?: boolean,
        config?: Config,
    ): string;
}
