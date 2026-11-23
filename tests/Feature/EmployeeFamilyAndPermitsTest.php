<?php

namespace Tests\Feature;

use App\Models\Country;
use App\Models\Employee;
use App\Models\EmployeeForeignAssignment;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Services\EmployeeExpiryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EmployeeFamilyAndPermitsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Storage::fake('local');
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

    private function employee(): Employee
    {
        return Employee::create(['employee_number' => 'E00001', 'first_name' => 'Janez', 'last_name' => 'Novak', 'is_active' => true]);
    }

    private function contact(array $override = []): array
    {
        return array_merge(['id' => null, 'full_name' => 'Marija Novak', 'relation' => 'žena', 'phone' => '041 111 222', 'is_primary' => true], $override);
    }

    public function test_family_section_is_hidden_and_protected_without_permission(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-list.edit']);

        $this->actingAs($user)
            ->get(route('employee-list.show', $employee))
            ->assertInertia(fn (Assert $page) => $page->missing('sections.family')->missing('sections.permits'));

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'family' => ['emergency_contacts' => [$this->contact()], 'children' => []],
            ])
            ->assertForbidden();
    }

    public function test_family_is_saved_and_only_one_primary_contact_is_allowed(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-family.view', 'employee-family.edit']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'family' => [
                    'emergency_contacts' => [$this->contact(), $this->contact(['full_name' => 'Peter Novak', 'relation' => 'brat'])],
                    'children' => [],
                ],
            ])
            ->assertSessionHasErrors('family.emergency_contacts.1.is_primary');

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'family' => [
                    'emergency_contacts' => [$this->contact(), $this->contact(['full_name' => 'Peter Novak', 'is_primary' => false])],
                    'children' => [['id' => null, 'full_name' => 'Luka Novak', 'birth_date' => '2018-05-04']],
                ],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('Marija Novak', $employee->emergencyContacts()->first()->full_name);
        $this->assertTrue($employee->emergencyContacts()->first()->is_primary);
        $this->assertSame('2018-05-04', $employee->children()->first()->birth_date->toDateString());
    }

    public function test_permit_and_a1_assignment_are_saved_with_files_and_permit_expiry_is_reported(): void
    {
        $employee = $this->employee();
        $austria = Country::where('code', 'AT')->first();
        $user = $this->userWith(['employee-list.view', 'employee-permits.view', 'employee-permits.edit']);

        $this->actingAs($user)
            ->post(route('employee-list.update', $employee), [
                '_method' => 'put',
                '_sections' => ['permits'],
                'permits' => [
                    'work_permits' => [[
                        'id' => '', 'type' => 'single_permit', 'number' => 'EDP-123', 'issued_at' => now()->subYear()->toDateString(),
                        'valid_to' => now()->addDays(10)->toDateString(), 'notes' => '', 'remove_file' => '0',
                        'file' => UploadedFile::fake()->create('dovoljenje.pdf', 40, 'application/pdf'),
                    ]],
                    'assignments' => [[
                        'id' => '', 'country_id' => $austria->id, 'from_date' => '2026-12-01', 'to_date' => '2026-12-31',
                        'a1_number' => 'A1-2026-55', 'notes' => '', 'remove_file' => '0',
                        'file' => UploadedFile::fake()->create('a1.pdf', 40, 'application/pdf'),
                    ]],
                ],
            ])
            ->assertSessionHasNoErrors();

        $assignment = EmployeeForeignAssignment::first();
        $this->assertSame($austria->id, $assignment->country_id);
        $this->assertNotNull($assignment->attachment());

        $this->actingAs($user)
            ->get(route('employee-list.files.show', [$employee, $assignment->attachment()]))
            ->assertOk();
        $this->actingAs($this->userWith(['employee-list.view']))
            ->get(route('employee-list.files.show', [$employee, $assignment->attachment()]))
            ->assertForbidden();

        $items = app(EmployeeExpiryService::class)->items($user, 30);
        $this->assertSame(['permit'], $items->pluck('kind')->all());
        $this->assertStringContainsString('EDP-123', $items->first()['title']);
        $this->assertSame([], app(EmployeeExpiryService::class)->items($this->userWith(['employee-list.view']), 30)->all());
    }

    public function test_assignment_end_must_not_precede_start(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-permits.view', 'employee-permits.edit']);

        $this->actingAs($user)
            ->put(route('employee-list.update', $employee), [
                'permits' => [
                    'work_permits' => [],
                    'assignments' => [[
                        'id' => null, 'country_id' => Country::where('code', 'DE')->value('id'),
                        'from_date' => '2026-12-10', 'to_date' => '2026-12-01', 'a1_number' => null, 'notes' => null, 'remove_file' => false,
                    ]],
                ],
            ])
            ->assertSessionHasErrors('permits.assignments.0.to_date');
    }
}
