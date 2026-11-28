<?php

namespace Tests\Feature;

use App\Modules\System\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SocioeconomicFormSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * @see FormTemplateController
 */
class SocioeconomicTemplateTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->seed(SocioeconomicFormSeeder::class);

        $this->admin = User::query()->where('email', 'admin@edusense.local')->firstOrFail();
    }

    public function test_returns_ordered_sections_with_required_and_repeatable_markers(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->getJson('/api/v1/socioeconomic/form-template')->assertOk();

        $response->assertJsonPath('data.key', 'socioeconomic')
            ->assertJsonPath('data.name', 'Ficha socioeconómica estudiantil');

        $sections = $response->json('data.sections');
        $this->assertCount(3, $sections);

        $this->assertSame('socioeconomic.section.family_group', $sections[0]['label_key']);
        $this->assertTrue($sections[0]['is_repeatable']);
        $this->assertSame(12, $sections[0]['max_repeats']);

        $this->assertSame('socioeconomic.section.economy_housing', $sections[1]['label_key']);
        $this->assertFalse($sections[1]['is_repeatable']);

        $this->assertSame('socioeconomic.section.health_background', $sections[2]['label_key']);
        $this->assertFalse($sections[2]['is_repeatable']);

        $firstSectionFields = $sections[0]['fields'];
        $this->assertCount(5, $firstSectionFields);
        $this->assertSame('full_name', $firstSectionFields[0]['key']);
        $this->assertTrue($firstSectionFields[0]['is_required']);
        $this->assertSame('text', $firstSectionFields[0]['type']);

        $this->assertSame('occupation', $firstSectionFields[3]['key']);
        $this->assertFalse($firstSectionFields[3]['is_required']);
    }

    public function test_rejects_users_without_view_socioeconomic_permission(): void
    {
        $teacher = User::query()->where('email', 'profesor@edusense.local')->firstOrFail();
        Sanctum::actingAs($teacher);

        $this->getJson('/api/v1/socioeconomic/form-template')->assertForbidden();

        $this->assertFalse($teacher->hasPermission('view_socioeconomic'));
    }
}
