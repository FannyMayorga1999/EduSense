<?php

namespace Tests\Feature;

use App\Modules\Academic\Submodules\Students\Models\Student;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use App\Modules\System\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SocioeconomicFormSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TmpDocCaptureTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Student $student;

    private array $captures = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->seed(SocioeconomicFormSeeder::class);

        $this->admin = User::query()->where('email', 'admin@edusense.local')->firstOrFail();
        $this->student = Student::factory()->create();
    }

    public function test_capture_socioeconomic(): void
    {
        Sanctum::actingAs($this->admin);

        $this->captures['form-template'] = $this->getJson('/api/v1/socioeconomic/form-template')->assertOk()->json();

        $store = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])
            ->assertCreated();
        $formId = $store->json('data.id');
        $this->captures['form.store'] = $store->json();

        $this->captures['form.duplicate'] = $this->postJson('/api/v1/socioeconomic/forms', ['student_id' => $this->student->id])->assertUnprocessable()->json();

        $section1 = FormSection::query()->where('sort_order', 1)->firstOrFail();
        $section2 = FormSection::query()->where('sort_order', 2)->firstOrFail();

        $this->captures['answers.save'] = $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $section1->id,
            'group_index' => 0,
            'answers' => ['full_name' => 'Juan Pérez', 'relationship' => 'padre', 'age' => 45],
        ])->assertOk()->json();

        $this->captures['answers.invalid'] = $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $section2->id,
            'answers' => ['household_members' => 'many'],
        ])->assertUnprocessable()->json();

        $this->captures['submit.missing'] = $this->postJson("/api/v1/socioeconomic/forms/{$formId}/submit")->assertUnprocessable()->json();

        $this->captures['form.show'] = $this->getJson("/api/v1/socioeconomic/forms/{$formId}")->assertOk()->json();

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => $section2->id,
            'answers' => [
                'housing_type' => 'casa',
                'housing_tenure' => 'propia',
                'household_members' => 4,
                'monthly_income' => 1200.5,
                'economic_status' => 'estable',
                'basic_services' => ['agua', 'luz', 'alcantarillado'],
            ],
        ])->assertOk();

        $this->putJson("/api/v1/socioeconomic/forms/{$formId}/answers", [
            'section_id' => FormSection::query()->where('sort_order', 3)->firstOrFail()->id,
            'answers' => [
                'has_chronic_disease' => false,
                'has_disability' => false,
                'health_insurance' => 'seguro_publico',
            ],
        ])->assertOk();

        $this->captures['form.submit'] = $this->postJson("/api/v1/socioeconomic/forms/{$formId}/submit")->assertOk()->json();

        $this->captures['form.index'] = $this->getJson('/api/v1/socioeconomic/forms')->assertOk()->json();

        $this->captures['student.detail'] = $this->getJson("/api/v1/students/{$this->student->id}")->assertOk()->json('data.socioeconomic_form');

        $pdf = $this->get("/api/v1/socioeconomic/forms/{$formId}/pdf");
        $pdf->assertOk();
        $this->captures['form.pdf'] = [
            'content-type' => $pdf->headers->get('Content-Type'),
            'content-disposition' => $pdf->headers->get('Content-Disposition'),
        ];

        $this->captures['form.delete'] = $this->deleteJson("/api/v1/socioeconomic/forms/{$formId}")->assertOk()->json();

        file_put_contents(storage_path('app/doc_capture.json'), json_encode($this->captures, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));

        $this->assertTrue(true);
    }
}
