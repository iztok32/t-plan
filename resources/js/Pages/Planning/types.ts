export interface PlanningAssignment {
    id: number;
    task_id: number;
    task_title: string;
    employee_id: number | null;
    employee_name: string | null;
    equipment_id: number | null;
    equipment_name: string | null;
    planned_start: string;
    planned_end: string;
    notes: string | null;
}

export interface PlanningEmployee {
    id: number;
    full_name: string;
}

export interface PlanningEquipment {
    id: number;
    name: string;
}

export interface PlanningTask {
    id: number;
    title: string;
}

export type ResourceType = 'all' | 'employee' | 'equipment';
