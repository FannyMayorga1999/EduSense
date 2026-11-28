<?php

namespace Tests\Feature;

use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicFormTemplate;
use App\Modules\System\Models\MenuItem;
use App\Modules\System\Models\Permission;
use Database\Seeders\MenuSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SocioeconomicFormSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Guarantees the reference data of the phase (permissions, menu entries and
 * the socioeconomic form template) is seeded idempotently and completely.
 */
class ReferenceDataSeedTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->seed(MenuSeeder::class);
        $this->seed(SocioeconomicFormSeeder::class);
    }

    public function test_seeders_are_idempotent(): void
    {
        $counts = fn (): array => [
            'permissions' => Permission::query()->count(),
            'menu' => MenuItem::query()->count(),
            'templates' => SocioeconomicFormTemplate::query()->count(),
            'sections' => FormSection::query()->count(),
            'fields' => FormSection::query()->withCount('fields')->get()->sum('fields_count'),
        ];

        $before = $counts();

        $this->seed(RolePermissionSeeder::class);
        $this->seed(MenuSeeder::class);
        $this->seed(SocioeconomicFormSeeder::class);

        $this->assertSame($before, $counts());
    }

    public function test_new_permissions_are_seeded(): void
    {
        $slugs = Permission::query()->pluck('slug')->all();

        foreach ([
            'view_periods', 'create_periods', 'edit_periods', 'delete_periods',
            'view_school_days', 'manage_school_days',
            'view_parallels', 'manage_parallels',
            'view_socioeconomic', 'edit_socioeconomic', 'export_socioeconomic',
        ] as $slug) {
            $this->assertContains($slug, $slugs);
        }
    }

    public function test_menu_entries_are_seeded(): void
    {
        $items = MenuItem::query()->pluck('key')->all();

        foreach (['periods', 'enrollments', 'socioeconomic'] as $key) {
            $this->assertContains($key, $items);
        }
    }

    public function test_socioeconomic_template_has_three_sections_with_fields(): void
    {
        $template = SocioeconomicFormTemplate::query()->where('key', 'socioeconomic')->firstOrFail();

        $sections = $template->sections()->with('fields')->get();

        $this->assertCount(3, $sections);
        $this->assertSame(
            [
                'socioeconomic.section.family_group',
                'socioeconomic.section.economy_housing',
                'socioeconomic.section.health_background',
            ],
            $sections->pluck('label_key')->all(),
        );

        $family = $sections->firstWhere('label_key', 'socioeconomic.section.family_group');

        $this->assertTrue($family->is_repeatable);
        $this->assertSame(12, $family->max_repeats);
        $this->assertCount(5, $family->fields);

        $economy = $sections->firstWhere('label_key', 'socioeconomic.section.economy_housing');
        $health = $sections->firstWhere('label_key', 'socioeconomic.section.health_background');

        $this->assertCount(6, $economy->fields);
        $this->assertCount(6, $health->fields);

        $requiredKeys = $sections->flatMap(fn (FormSection $section) => $section->fields)
            ->filter->is_required
            ->pluck('key');

        $this->assertContains('full_name', $requiredKeys);
        $this->assertContains('housing_type', $requiredKeys);
        $this->assertContains('health_insurance', $requiredKeys);
    }
}
