<?php

namespace Tests\Feature;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use App\Modules\System\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * CRUD and validations of the hierarchical academic sub-periods.
 */
class AcademicPeriodModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $teacher;

    private AcademicTerm $term;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->admin = User::query()->where('email', 'admin@edusense.local')->firstOrFail();
        $this->teacher = User::query()->where('email', 'profesor@edusense.local')->firstOrFail();

        $this->term = AcademicTerm::factory()->create([
            'name' => '2026-2027',
            'start_date' => '2026-09-01',
            'end_date' => '2027-08-31',
        ]);
    }

    public function test_admin_can_create_a_quimester_within_the_term(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/academic/periods', [
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'sequence' => 1,
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
            'weight' => 40,
        ])->assertCreated()
            ->assertJsonPath('data.name', 'Quimestre 1')
            ->assertJsonPath('data.type', 'quimester')
            ->assertJsonPath('data.term_id', $this->term->id);

        $this->assertDatabaseHas('aca_periods', ['term_id' => $this->term->id, 'name' => 'Quimestre 1']);
    }

    public function test_admin_can_create_a_partial_inside_a_quimester(): void
    {
        Sanctum::actingAs($this->admin);

        $quimester = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
        ]);

        $this->postJson('/api/v1/academic/periods', [
            'term_id' => $this->term->id,
            'type' => 'partial',
            'parent_id' => $quimester->id,
            'name' => 'Parcial 1',
            'sequence' => 1,
            'start_date' => '2026-09-01',
            'end_date' => '2026-10-15',
        ])->assertCreated()
            ->assertJsonPath('data.type', 'partial')
            ->assertJsonPath('data.parent_id', $quimester->id)
            ->assertJsonPath('data.parent.name', 'Quimestre 1');
    }

    public function test_dates_outside_the_academic_year_are_rejected(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/academic/periods', [
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Fuera de rango',
            'sequence' => 1,
            'start_date' => '2026-01-01',
            'end_date' => '2026-08-31',
        ])->assertUnprocessable()->assertJsonValidationErrors('start_date');
    }

    public function test_overlapping_sibling_periods_are_rejected(): void
    {
        Sanctum::actingAs($this->admin);

        Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
        ]);

        $this->postJson('/api/v1/academic/periods', [
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 2',
            'sequence' => 2,
            'start_date' => '2026-11-01',
            'end_date' => '2027-02-15',
        ])->assertUnprocessable()->assertJsonValidationErrors('start_date');
    }

    public function test_hierarchy_rules_are_enforced(): void
    {
        Sanctum::actingAs($this->admin);

        $quimester = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
        ]);

        $this->postJson('/api/v1/academic/periods', [
            'term_id' => $this->term->id,
            'type' => 'partial',
            'name' => 'Sin padre',
            'sequence' => 1,
            'start_date' => '2026-09-01',
            'end_date' => '2026-10-15',
        ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');

        $this->postJson('/api/v1/academic/periods', [
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'parent_id' => $quimester->id,
            'name' => 'Con padre',
            'sequence' => 2,
            'start_date' => '2027-01-01',
            'end_date' => '2027-02-15',
        ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');
    }

    public function test_teacher_can_view_periods_but_not_manage_them(): void
    {
        Sanctum::actingAs($this->teacher);

        Period::factory()->create(['term_id' => $this->term->id, 'name' => 'Quimestre 1']);

        $this->getJson('/api/v1/academic/periods')->assertOk();

        $payload = [
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Nuevo',
            'sequence' => 1,
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
        ];

        $this->postJson('/api/v1/academic/periods', $payload)->assertForbidden();

        $period = Period::query()->firstOrFail();

        $this->putJson("/api/v1/academic/periods/{$period->id}", ['name' => 'Renombrar'])->assertForbidden();
        $this->deleteJson("/api/v1/academic/periods/{$period->id}")->assertForbidden();
    }

    public function test_tree_groups_partials_by_parent(): void
    {
        Sanctum::actingAs($this->admin);

        $first = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'sequence' => 1,
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
        ]);
        $second = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 2',
            'sequence' => 2,
            'start_date' => '2027-01-05',
            'end_date' => '2027-04-30',
        ]);

        Period::factory()->within($first)->create(['name' => 'Parcial 1', 'sequence' => 1]);
        Period::factory()->within($second)->create(['name' => 'Parcial 3', 'sequence' => 1]);

        $this->getJson("/api/v1/academic/terms/{$this->term->id}/periods")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Quimestre 1')
            ->assertJsonPath('data.0.children.0.name', 'Parcial 1')
            ->assertJsonPath('data.1.name', 'Quimestre 2')
            ->assertJsonPath('data.1.children.0.name', 'Parcial 3');
    }

    public function test_period_with_children_cannot_be_deleted(): void
    {
        Sanctum::actingAs($this->admin);

        $quimester = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'start_date' => '2026-09-01',
            'end_date' => '2026-12-31',
        ]);
        Period::factory()->within($quimester)->create(['name' => 'Parcial 1']);

        $this->deleteJson("/api/v1/academic/periods/{$quimester->id}")->assertUnprocessable();

        $this->assertDatabaseHas('aca_periods', ['id' => $quimester->id]);
    }
}
