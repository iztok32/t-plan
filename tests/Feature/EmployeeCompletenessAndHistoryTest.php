<?php

namespace Tests\Feature;

use App\Models\Country;
use App\Models\Employee;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Services\EmployeeCompletenessService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EmployeeCompletenessAndHistoryTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_EMSO = '1405971500003';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function userWith(array $permissions): User
    {
        $role = Role::create(['name' => 'Test', 'slug' => 'test-'.uniqid()]);
        foreach ($permissions as $slug) {
            $role->permissions()->attach(Permission::firstOrCreate(
                ['slug' => $slug],
                ['name' => $slug, 'module' => explode('.', $slug)[0], 'is_active' => true],
            ));
        }
        $user = User::factory()->create();
        $user->roles()->attach($role);

        return $user;
    }

    private function employee(array $attributes = []): Employee
    {
        return Employee::create(array_merge(['employee_number' => 'E00001', 'first_name' => 'Janez', 'last_name' => 'Novak', 'is_active' => true], $attributes));
    }

    private function missingFor(Employee $employee, User $user): array
    {
        $service = app(EmployeeCompletenessService::class);
        $sections = $service->checkedSections($user);
        $service->load(Employee::whereKey($employee->id)->get(), $sections);

        return $service->missing($employee->fresh(), $sections);
    }

    public function test_only_required_sections_the_user_can_see_are_checked(): void
    {
        $employee = $this->employee();

        // privzeto obvezni: personal, contracts, family, permits
        $this->assertSame([], $this->missingFor($employee, $this->userWith(['employee-list.view'])));

        $hr = $this->userWith(['employee-list.view', 'employee-personal.view', 'employee-contracts.view', 'employee-family.view']);
        $this->assertSame(['personal', 'contracts', 'family'], $this->missingFor($employee, $hr));

        setting()->set('hr.required_family', false);
        $this->assertSame(['personal', 'contracts'], $this->missingFor($employee, $hr));
    }

    public function test_sections_are_complete_when_filled(): void
    {
        $employee = $this->employee(['emso' => self::VALID_EMSO, 'tax_number' => '10000011']);
        $employee->addresses()->create(['type' => 'permanent', 'address' => 'Slovenska 1', 'city' => 'Ljubljana']);
        $employee->contracts()->create(['type' => 'indefinite', 'start_date' => now()->subYear()]);
        $employee->emergencyContacts()->create(['full_name' => 'Marija', 'phone' => '041 111 222', 'is_primary' => true]);

        $hr = $this->userWith(['employee-list.view', 'employee-personal.view', 'employee-contracts.view', 'employee-family.view']);
        $this->assertSame([], $this->missingFor($employee, $hr));

        // Pretečena pogodba ne šteje kot veljavna.
        $employee->contracts()->update(['type' => 'fixed_term', 'end_date' => now()->subDay()]);
        $this->assertSame(['contracts'], $this->missingFor($employee, $hr));

        // Neaktivni zaposleni se ne preverja.
        $employee->update(['is_active' => false]);
        $this->assertSame([], $this->missingFor($employee, $hr));
    }

    public function test_work_permit_is_required_only_for_non_eu_citizens(): void
    {
        $user = $this->userWith(['employee-list.view', 'employee-permits.view']);
        $croatian = $this->employee(['citizenship_country_id' => Country::where('code', 'HR')->value('id')]);
        $bosnian = $this->employee(['employee_number' => 'E00002', 'citizenship_country_id' => Country::where('code', 'BA')->value('id')]);

        $this->assertSame([], $this->missingFor($croatian, $user));
        $this->assertSame(['permits'], $this->missingFor($bosnian, $user));

        $bosnian->workPermits()->create(['type' => 'single_permit', 'valid_to' => now()->subDay()]);
        $this->assertSame(['permits'], $this->missingFor($bosnian, $user));

        $bosnian->workPermits()->create(['type' => 'single_permit', 'valid_to' => now()->addYear()]);
        $this->assertSame([], $this->missingFor($bosnian, $user));
    }

    public function test_list_and_card_show_missing_sections(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-family.view']);

        $this->actingAs($user)->get(route('employee-list.index'))
            ->assertInertia(fn (Assert $page) => $page->where('employees.0.missing', ['family']));

        $this->actingAs($user)->get(route('employee-list.show', $employee))
            ->assertInertia(fn (Assert $page) => $page->where('missing', ['family'])->missing('history'));
    }

    public function test_history_is_loaded_lazily_and_hides_sections_without_permission(): void
    {
        // Revizije se v konzoli (testi) privzeto ne beležijo.
        config(['audit.console' => true]);
        $employee = $this->employee();
        $editor = $this->userWith([
            'employee-list.view', 'employee-list.edit', 'employee-personal.view', 'employee-personal.edit',
            'employee-family.view', 'employee-family.edit',
        ]);
        $address = ['address' => null, 'postal_code' => null, 'city' => null, 'country_id' => null];

        $this->actingAs($editor)->put(route('employee-list.update', $employee), [
            'personal' => [
                'emso' => self::VALID_EMSO, 'tax_number' => null, 'date_of_birth' => null, 'place_of_birth' => null,
                'citizenship_country_id' => null, 'iban' => null, 'bank_name' => null,
                'permanent_address' => $address, 'has_temporary_address' => false, 'temporary_address' => $address,
            ],
            'family' => ['emergency_contacts' => [['id' => null, 'full_name' => 'Marija', 'relation' => null, 'phone' => '041 111 222', 'is_primary' => true]], 'children' => []],
        ])->assertSessionHasNoErrors();
        $employee->update(['phone' => '031 000 000']);

        $this->actingAs($editor)->get(route('employee-list.show', $employee))
            ->assertInertia(fn (Assert $page) => $page->reloadOnly('history', fn (Assert $reload) => $reload
                ->where('history', fn ($history) => collect($history)->pluck('section')->contains('personal')
                    && collect($history)->pluck('section')->contains('family')
                    && collect($history)->pluck('section')->contains('basic'))));

        $limited = $this->userWith(['employee-list.view']);
        $this->actingAs($limited)->get(route('employee-list.show', $employee))
            ->assertInertia(fn (Assert $page) => $page->reloadOnly('history', fn (Assert $reload) => $reload
                ->where('history', fn ($history) => collect($history)->pluck('section')->unique()->values()->all() === ['basic']
                    && ! str_contains(json_encode($history), 'emso'))));
    }
}
