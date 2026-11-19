<?php

namespace Tests\Feature;

use App\Models\DocumentType;
use App\Models\Employee;
use App\Models\EmployeeDocument;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Services\EmployeeExpiryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EmployeeCompetencesAndDocumentsTest extends TestCase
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

    private function employee(string $number = 'E00001'): Employee
    {
        return Employee::create(['employee_number' => $number, 'first_name' => 'Janez', 'last_name' => 'Novak', 'is_active' => true]);
    }

    private function document(array $override = []): array
    {
        return array_merge([
            'id' => null,
            'document_type_id' => DocumentType::first()->id,
            'title' => 'Zdravniško spričevalo 2026',
            'valid_from' => '2026-01-10',
            'valid_to' => '2029-01-10',
            'notes' => null,
            'remove_file' => false,
        ], $override);
    }

    public function test_competences_are_saved_with_certificate_attachment_via_multipart(): void
    {
        $employee = $this->employee();
        $user = $this->userWith(['employee-list.view', 'employee-list.edit']);

        $this->actingAs($user)
            ->post(route('employee-list.update', $employee), [
                '_method' => 'put',
                '_sections' => ['competences'],
                // education izpuščen, kot ga izpusti FormData pri prazni tabeli
                'competences' => [
                    'qualifications' => [[
                        'id' => '',
                        'title' => 'Izpit za bager',
                        'issuer' => 'Gradbeni center',
                        'issued_at' => '2024-03-01',
                        'expires_at' => '2028-03-01',
                        'notes' => '',
                        'remove_file' => '0',
                        'file' => UploadedFile::fake()->create('izpit.pdf', 120, 'application/pdf'),
                    ]],
                ],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $qualification = $employee->qualifications()->first();
        $this->assertSame('Izpit za bager', $qualification->title);
        $this->assertSame(0, $employee->education()->count());

        $media = $qualification->attachment();
        $this->assertNotNull($media);
        $this->assertSame('local', $media->disk);
        Storage::disk('local')->assertExists($media->getPathRelativeToRoot());
    }

    public function test_new_document_requires_file_and_permission(): void
    {
        $employee = $this->employee();

        $this->actingAs($this->userWith(['employee-list.view', 'employee-list.edit']))
            ->put(route('employee-list.update', $employee), ['_sections' => ['documents'], 'documents' => [$this->document()]])
            ->assertForbidden();

        $this->actingAs($this->userWith(['employee-list.view', 'employee-documents.view', 'employee-documents.edit']))
            ->put(route('employee-list.update', $employee), ['_sections' => ['documents'], 'documents' => [$this->document()]])
            ->assertSessionHasErrors('documents.0.file');
    }

    public function test_document_file_is_served_only_with_permission_and_for_its_employee(): void
    {
        $employee = $this->employee();
        $other = $this->employee('E00002');
        $editor = $this->userWith(['employee-list.view', 'employee-documents.view', 'employee-documents.edit']);

        $this->actingAs($editor)
            ->post(route('employee-list.update', $employee), [
                '_method' => 'put',
                '_sections' => ['documents'],
                'documents' => [$this->document(['file' => UploadedFile::fake()->create('spricevalo.pdf', 50, 'application/pdf')])],
            ])
            ->assertSessionHasNoErrors();

        $media = EmployeeDocument::first()->attachment();

        $this->actingAs($editor)->get(route('employee-list.files.show', [$employee, $media]))->assertOk();
        $this->actingAs($editor)->get(route('employee-list.files.show', [$other, $media]))->assertNotFound();
        $this->actingAs($this->userWith(['employee-list.view']))
            ->get(route('employee-list.files.show', [$employee, $media]))
            ->assertForbidden();
    }

    public function test_documents_section_is_hidden_without_permission(): void
    {
        $employee = $this->employee();

        $this->actingAs($this->userWith(['employee-list.view']))
            ->get(route('employee-list.show', $employee))
            ->assertInertia(fn (Assert $page) => $page
                ->has('sections.competences')
                ->missing('sections.documents')
                ->where('options.documentTypes', []));
    }

    public function test_removing_all_contracts_while_uploading_a_document_in_the_same_save(): void
    {
        $employee = $this->employee();
        $employee->contracts()->create(['type' => 'indefinite', 'start_date' => '2023-01-01']);
        $user = $this->userWith([
            'employee-list.view', 'employee-contracts.view', 'employee-contracts.edit',
            'employee-documents.view', 'employee-documents.edit',
        ]);

        // FormData prazen seznam pogodb izpusti; _sections pove, da je bil sklop poslan.
        $this->actingAs($user)
            ->post(route('employee-list.update', $employee), [
                '_method' => 'put',
                '_sections' => ['contracts', 'documents'],
                'documents' => [$this->document(['file' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')])],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(0, $employee->contracts()->count());
        $this->assertSame(1, $employee->documents()->count());
    }

    public function test_expiry_service_reports_expiring_items_and_ignores_renewed_ones(): void
    {
        $employee = $this->employee();
        $employee->qualifications()->create(['title' => 'Varstvo pri delu', 'expires_at' => now()->subDays(10)]);
        $employee->qualifications()->create(['title' => 'Varstvo pri delu', 'expires_at' => now()->addYears(2)]); // obnovljen
        $employee->qualifications()->create(['title' => 'Viličar', 'expires_at' => now()->addDays(5)]);
        $employee->contracts()->create(['type' => 'fixed_term', 'start_date' => now()->subYear(), 'end_date' => now()->subDays(3)]);

        $limited = $this->userWith(['employee-list.view']);
        $items = app(EmployeeExpiryService::class)->items($limited, 30);
        $this->assertSame(['Viličar'], $items->pluck('title')->all());
        $this->assertSame(EmployeeExpiryService::EXPIRING, $items->first()['status']);

        $withContracts = $this->userWith(['employee-list.view', 'employee-contracts.view']);
        $items = app(EmployeeExpiryService::class)->items($withContracts, 30);
        $this->assertEqualsCanonicalizing(['qualification', 'contract'], $items->pluck('kind')->all());
        $this->assertSame(EmployeeExpiryService::EXPIRED, $items->firstWhere('kind', 'contract')['status']);

        $this->actingAs($withContracts)
            ->get(route('employee-list.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.0.alerts.expired', 1)
                ->where('employees.0.alerts.expiring', 1));
    }
}
