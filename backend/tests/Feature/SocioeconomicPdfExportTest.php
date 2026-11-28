<?php

namespace Tests\Feature;

use App\Modules\Academic\Submodules\Students\Models\Student;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicForm;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicFormTemplate;
use App\Modules\System\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SocioeconomicFormSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * PDF export of the student socioeconomic form.
 */
class SocioeconomicPdfExportTest extends TestCase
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

    private function draftForm(): SocioeconomicForm
    {
        $template = SocioeconomicFormTemplate::query()->where('is_active', true)->firstOrFail();
        $form = SocioeconomicForm::query()->create([
            'student_id' => $this->student->id,
            'template_id' => $template->id,
            'status' => 'draft',
        ]);

        $section = FormSection::query()->where('sort_order', 2)->firstOrFail();
        $field = $section->fields()->where('key', 'housing_type')->firstOrFail();

        $form->answers()->create([
            'field_id' => $field->id,
            'group_index' => 0,
            'value' => 'casa',
        ]);

        return $form;
    }

    public function test_returns_a_pdf_document(): void
    {
        Sanctum::actingAs($this->admin);

        $form = $this->draftForm();

        $response = $this->get("/api/v1/socioeconomic/forms/{$form->id}/pdf");

        $response->assertOk();
        $this->assertStringStartsWith('application/pdf', (string) $response->headers->get('Content-Type'));
        $this->assertNotEmpty($response->getContent());
    }

    public function test_denies_the_export_without_permission(): void
    {
        Sanctum::actingAs($this->teacher);

        $form = $this->draftForm();

        $this->get("/api/v1/socioeconomic/forms/{$form->id}/pdf")->assertForbidden();
    }
}
