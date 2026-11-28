<?php

namespace Tests\Feature;

use App\Modules\Academic\Submodules\Students\Models\Student;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicForm;
use App\Modules\System\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SocioeconomicFormSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Socioeconomic form CRUD: draft, answer upsert, repeatable groups,
 * dynamic validation and submission.
 */
class SocioeconomicFormModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $teacher;

    private Student $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->seed(SocioeconomicFormSeeder::class);

        $this->admin = User::query()->where('email', 'admin@edusense.local')->firstOrFail();
        $this->teacher = User::query()->where('email', 'profesor@edusense.local')->firstOrFail();
        $this->student = Student::factory()->create();
    }

    private function sectionId(int $sortOrder): int
    {
        return FormSection::query()->where('sort_order', $sortOrder)->firstOrFail()->id;
    }

    public function test_saves_a_draft_and_rejects_a_second_form_for_the_same_student(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.student_id', $this->student->id);

        $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('student_id');
    }

    public function test_updates_answers_without_duplicating_them(): void
    {
        Sanctum::actingAs($this->admin);

        $formId = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated()
            ->json('data.id');

        $payload = [
            'section_id' => $this->sectionId(1),
            'group_index' => 0,
            'answers' => ['full_name' => 'Juan Pérez', 'relationship' => 'padre', 'age' => 45],
        ];

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", $payload)
            ->assertOk()
            ->assertJsonPath('data.0.groups.0.full_name', 'Juan Pérez');

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", $payload)
            ->assertOk()
            ->assertJsonPath('data.0.groups.0.age', 45);

        $this->assertDatabaseCount('psy_socioeconomic_forms', 1);
        $this->assertDatabaseCount('psy_socioeconomic_answers', 3);

        $this->assertDatabaseHas('psy_socioeconomic_answers', [
            'form_id' => $formId,
            'group_index' => 0,
        ]);
    }

    public function test_stores_multiple_entries_of_a_repeatable_section(): void
    {
        Sanctum::actingAs($this->admin);

        $formId = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated()
            ->json('data.id');

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(1),
            'group_index' => 0,
            'answers' => ['full_name' => 'Juan Pérez', 'relationship' => 'padre', 'age' => 45],
        ])->assertOk();

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(1),
            'group_index' => 1,
            'answers' => ['full_name' => 'María López', 'relationship' => 'madre', 'age' => 42],
        ])->assertOk();

        $this->assertDatabaseCount('psy_socioeconomic_answers', 6);

        $this->getJson("/api/v1/socioeconomic/forms/{$formId}")
            ->assertOk()
            ->assertJsonPath('data.answers.0.is_repeatable', true)
            ->assertJsonPath('data.answers.0.groups.0.full_name', 'Juan Pérez')
            ->assertJsonPath('data.answers.0.groups.1.full_name', 'María López');
    }

    public function test_rejects_invalid_values_and_missing_required_fields_on_submit(): void
    {
        Sanctum::actingAs($this->admin);

        $formId = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated()
            ->json('data.id');

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(1),
            'answers' => ['age' => 'not-a-number'],
        ])->assertUnprocessable();

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(1),
            'answers' => ['relationship' => 'primo'],
        ])->assertUnprocessable();

        $response = $this->postJson("/api/v1/socioeconomic/forms/{$formId}/submit")
            ->assertUnprocessable();

        $this->assertArrayHasKey('answers.full_name', $response->json('errors'));
    }

    public function test_submits_the_form_when_all_required_fields_are_present(): void
    {
        Sanctum::actingAs($this->admin);

        $formId = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated()
            ->json('data.id');

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(1),
            'answers' => ['full_name' => 'Juan Pérez', 'relationship' => 'padre', 'age' => 45],
        ])->assertOk();

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(2),
            'answers' => [
                'housing_type' => 'casa',
                'housing_tenure' => 'propia',
                'household_members' => 4,
                'economic_status' => 'estable',
                'basic_services' => ['agua', 'luz'],
            ],
        ])->assertOk();

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $this->sectionId(3),
            'answers' => [
                'has_chronic_disease' => false,
                'has_disability' => false,
                'health_insurance' => 'seguro_publico',
            ],
        ])->assertOk();

        $this->postJson("/api/v1/socioeconomic/forms/{$formId}/submit")
            ->assertOk()
            ->assertJsonPath('data.status', 'submitted')
            ->assertJsonPath('data.submitted_at', fn ($value) => $value !== null);

        $this->assertDatabaseHas('psy_socioeconomic_forms', ['id' => $formId, 'status' => 'submitted']);
    }

    public function test_exposes_the_socioeconomic_status_in_the_student_detail(): void
    {
        Sanctum::actingAs($this->admin);

        $withoutForm = Student::factory()->create();

        $this->getJson("/api/v1/students/{$withoutForm->id}")
            ->assertOk()
            ->assertJsonPath('data.socioeconomic_form', null);

        $formId = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated()
            ->json('data.id');

        $this->getJson("/api/v1/students/{$this->student->id}")
            ->assertOk()
            ->assertJsonPath('data.socioeconomic_form.status', 'draft')
            ->assertJsonPath('data.socioeconomic_form.submitted_at', null);

        SocioeconomicForm::query()->whereKey($formId)->update([
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);

        $this->getJson("/api/v1/students/{$this->student->id}")
            ->assertOk()
            ->assertJsonPath('data.socioeconomic_form.status', 'submitted')
            ->assertJsonPath('data.socioeconomic_form.submitted_at', fn ($value) => $value !== null);
    }

    public function test_requires_socioeconomic_permissions(): void
    {
        Sanctum::actingAs($this->teacher);

        $this->getJson('/api/v1/socioeconomic/forms')->assertForbidden();
        $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])->assertForbidden();

        $form = SocioeconomicForm::query()->create([
            'student_id' => $this->student->id,
            'status' => 'draft',
        ]);

        $this->getJson("/api/v1/socioeconomic/forms/{$form->id}")->assertForbidden();
        $this->putJson("/api/v1/socioeconomic/forms/{$form->id}/answers", [
            'section_id' => $this->sectionId(1),
            'answers' => ['full_name' => 'X'],
        ])->assertForbidden();
        $this->postJson("/api/v1/socioeconomic/forms/{$form->id}/submit")->assertForbidden();
        $this->deleteJson("/api/v1/socioeconomic/forms/{$form->id}")->assertForbidden();
    }
}
