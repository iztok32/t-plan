<?php

namespace Tests\Feature;

use App\Models\Country;
use App\Models\Employee;
use App\Models\EmployeeContract;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EmployeeCardTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_EMSO = '1405971500003';

    private const VALID_TAX = '10000011';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function userWith(array $permissions): User
    {
        $role = Role::create(['name' => 'Test', 'slug' => 'test-'.uniqid()]);
        foreach ($permissions as $slug) {
            $permission = Permission::firstOrCreate(
                ['slug' => $slug],
                ['name' => $slug, 'module' => explode('.', $slug)[0], 'is_active' => true],
            );
            $role->permissions()->attach($permission);
        }
        $user = User::factory()->create();
        $user->roles()->attach($role);

        return $user;
    }

    private function employee(): Employee
    {
        return Employee::create([
            'employee_number' => 'E00001',
            'first_name' => 'Janez',
            'last_name' => 'Novak',
            'is_active' => true,
        ]);
    }

    private function basicPayload(Employee $e, array $override = []): array
    {
        return array_merge([
            'employee_number' => $e->employee_number,
            'first_name' => $e->first_name,
            'last_name' => $e->last_name,
            'gender' => null,
            'email' => null,
            'phone' => null,
            'work_phone' => null,
            'department_id' => null,
            'job_title_id' => null,
            'is_active' => true,
            'notes' => null,
        ], $override);
    }

    private function personalPayload(array $override = []): array
    {
        $address = ['address' => null, 'postal_code' => null, 'city' => null, 'country_id' => null];

        return array_merge([
            'emso' => null,
            'tax_number' => null,
            'date_of_birth' => null,
            'place_of_birth' => null,
            'citizenship_country_id' => null,
            'iban' => null,
            'bank_name' => null,
            'permanent_address' => $address,
            'has_temporary_address' => false,
            'temporary_address' => $address,
        ], $override);
    }

    private function contract(array $override = []): array
    {
        return array_merge([
            'id' => null,
            'type' => 'indefinite',
            'contract_number' => null,
            'start_date' => '2024-01-01',
            'end_date' => null,
            'probation_end_date' => null,
            'notice_period_days' => null,
            'daily_hours' => 8,
            'weekly_hours' => 40,
            'notes' => null,
        ], $override);
    }

    public function test_sensitive_sections_are_not_sent_without_view_permission(): void
    {
        $employee = $this->employee();
        $employee->update(['emso' => self::VALID_EMSO]);

        $this->actingAs($this->userWith(['employee-list.view']))
            ->get(route('employee-list.show', $employee))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employee/EmployeeCard/Show')
                ->has('sections.basic')
                ->missing('sections.personal')
                ->missing('sections.contracts')
                ->where('permissions.personal.view', false));
    }

    public function test_sensitive_sections_are_sent_with_view_permission(): void
    {
        $employee = $this->employee();
        $employee->update(['emso' => self::VALID_EMSO]);

        $this->actingAs($this->userWith(['employee-list.view', 'employee-personal.view', 'employee-contracts.view']))
            ->get(route('employee-list.show', $employee))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('sections.personal.emso', self::VALID_EMSO)
                ->has('sections.contracts', 0)
                ->where('permissions.personal.edit', false));
    }

    public function test_multiple_sections_are_saved_together(): void
    {
        $employee = $this->employee();
        $slovenia = Country::where('code', 'SI')->first();
        $user = $this->userWith([
            'employee-list.view', 'employee-list.edit',
            'employee-personal.view', 'employee-personal.edit',
            'employee-contracts.view', 'employee-contracts.edit',
        ]);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'basic' => $this->basicPayload($employee, ['phone' => '041 123 456']),
                'personal' => $this->personalPayload([
                    'emso' => self::VALID_EMSO,
                    'tax_number' => self::VALID_TAX,
                    'iban' => 'si56 0201 0001 2345 678',
                    'permanent_address' => ['address' => 'Slovenska cesta 1', 'postal_code' => '1000', 'city' => 'Ljubljana', 'country_id' => $slovenia->id],
                ]),
                'contracts' => [$this->contract()],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $employee->refresh();
        $this->assertSame('041 123 456', $employee->phone);
        $this->assertSame(self::VALID_EMSO, $employee->emso);
        $this->assertSame('SI56020100012345678', $employee->iban);
        $this->assertSame('Ljubljana', $employee->permanentAddress->city);
        $this->assertNull($employee->temporaryAddress);
        $this->assertCount(1, $employee->contracts);
        $this->assertSame('indefinite', $employee->currentContract->type->value);
    }

    public function test_section_cannot_be_saved_without_its_permission(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-list.edit', 'employee-personal.view']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'basic' => $this->basicPayload($employee),
                'personal' => $this->personalPayload(['emso' => self::VALID_EMSO]),
            ])
            ->assertForbidden();

        $this->assertNull($employee->fresh()->emso);
    }

    public function test_invalid_emso_and_tax_number_are_rejected(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-personal.view', 'employee-personal.edit']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'personal' => $this->personalPayload(['emso' => '1405971500002', 'tax_number' => '10000015']),
            ])
            ->assertSessionHasErrors(['personal.emso', 'personal.tax_number']);
    }

    public function test_overlapping_contracts_and_missing_fixed_term_end_are_rejected(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-contracts.view', 'employee-contracts.edit']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'contracts' => [
                    $this->contract(['start_date' => '2024-01-01', 'end_date' => '2024-12-31', 'type' => 'fixed_term']),
                    $this->contract(['start_date' => '2024-06-01']),
                    $this->contract(['start_date' => '2026-01-01', 'type' => 'fixed_term']),
                ],
            ])
            ->assertSessionHasErrors(['contracts.1.start_date', 'contracts.2.end_date']);
    }

    public function test_contract_missing_from_list_is_soft_deleted(): void
    {
        $employee = $this->employee();
        $old = $employee->contracts()->create(['type' => 'fixed_term', 'start_date' => '2022-01-01', 'end_date' => '2022-12-31']);
        $current = $employee->contracts()->create(['type' => 'indefinite', 'start_date' => '2023-01-01']);
        $user = $this->userWith(['employee-list.view', 'employee-contracts.view', 'employee-contracts.edit']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'contracts' => [$this->contract(['id' => $current->id, 'start_date' => '2023-01-01', 'notes' => 'Posodobljeno'])],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSoftDeleted($old);
        $this->assertSame('Posodobljeno', $current->fresh()->notes);
    }

    public function test_contract_of_another_employee_cannot_be_modified(): void
    {
        $employee = $this->employee();
        $other = Employee::create(['employee_number' => 'E00002', 'first_name' => 'Ana', 'last_name' => 'Kos', 'is_active' => true]);
        $foreign = $other->contracts()->create(['type' => 'indefinite', 'start_date' => '2023-01-01']);
        $user = $this->userWith(['employee-list.view', 'employee-contracts.view', 'employee-contracts.edit']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'contracts' => [$this->contract(['id' => $foreign->id])],
            ])
            ->assertSessionHasErrors('contracts.0.id');

        $this->assertNotSoftDeleted(EmployeeContract::find($foreign->id));
    }

    public function test_list_shows_contract_type_only_with_permission(): void
    {
        $employee = $this->employee();
        $employee->contracts()->create(['type' => 'indefinite', 'start_date' => '2023-01-01']);

        $this->actingAs($this->userWith(['employee-list.view']))
            ->get(route('employee-list.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('canViewContracts', false)
                ->where('employees.0.contract_type', null));

        $this->actingAs($this->userWith(['employee-list.view', 'employee-contracts.view']))
            ->get(route('employee-list.index'))
            ->assertInertia(fn (Assert $page) => $page->where('employees.0.contract_type', 'indefinite'));
    }
}
