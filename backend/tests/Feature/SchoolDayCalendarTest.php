<?php

namespace Tests\Feature;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use App\Modules\Academic\Models\SchoolDay;
use App\Modules\System\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * School-day calendar: generation, reclassification, duplicates and counts.
 */
class SchoolDayCalendarTest extends TestCase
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

    public function test_generate_creates_school_days_for_selected_weekdays(): void
    {
        Sanctum::actingAs($this->admin);

        $quimester = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'start_date' => '2026-09-01',
            'end_date' => '2027-08-31',
        ]);

        $this->postJson('/api/v1/academic/school-days/generate', [
            'term_id' => $this->term->id,
            'start_date' => '2026-09-01',
            'end_date' => '2026-09-07',
            'weekdays' => [1, 2, 3, 4, 5],
        ])->assertOk()->assertJsonPath('data.created', 5)->assertJsonPath('data.skipped', 0);

        $this->assertDatabaseCount('aca_school_days', 5);
        $this->assertFalse(SchoolDay::query()->where('term_id', $this->term->id)->whereDate('date', '2026-09-05')->exists());
        $this->assertFalse(SchoolDay::query()->where('term_id', $this->term->id)->whereDate('date', '2026-09-06')->exists());
        $this->assertSame(5, SchoolDay::query()->whereNotNull('period_id')->count());
        $this->assertSame($quimester->id, SchoolDay::query()->first()?->period_id);
    }

    public function test_generate_skips_dates_that_already_exist(): void
    {
        Sanctum::actingAs($this->admin);

        SchoolDay::query()->create([
            'term_id' => $this->term->id,
            'date' => '2026-09-01',
            'type' => 'holiday',
            'description' => 'Feriado inicial',
        ]);

        $this->postJson('/api/v1/academic/school-days/generate', [
            'term_id' => $this->term->id,
            'start_date' => '2026-09-01',
            'end_date' => '2026-09-07',
            'weekdays' => [1, 2, 3, 4, 5],
        ])->assertOk()->assertJsonPath('data.created', 4)->assertJsonPath('data.skipped', 1);

        $this->assertDatabaseCount('aca_school_days', 5);
        $this->assertTrue(SchoolDay::query()->whereDate('date', '2026-09-01')->where('type', 'holiday')->exists());
    }

    public function test_date_can_be_marked_as_holiday(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/academic/school-days', [
            'term_id' => $this->term->id,
            'date' => '2026-10-09',
            'type' => 'school_day',
        ])->assertCreated()->assertJsonPath('data.type', 'school_day');

        $day = SchoolDay::query()->whereDate('date', '2026-10-09')->firstOrFail();

        $this->putJson("/api/v1/academic/school-days/{$day->id}", [
            'type' => 'holiday',
            'description' => 'Batalla de Pichincha',
        ])->assertOk()->assertJsonPath('data.type', 'holiday');

        $this->assertDatabaseHas('aca_school_days', ['id' => $day->id, 'type' => 'holiday']);
    }

    public function test_duplicate_dates_are_rejected(): void
    {
        Sanctum::actingAs($this->admin);

        $payload = [
            'term_id' => $this->term->id,
            'date' => '2026-11-02',
            'type' => 'school_day',
        ];

        $this->postJson('/api/v1/academic/school-days', $payload)->assertCreated();

        $this->postJson('/api/v1/academic/school-days', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('date');
    }

    public function test_dates_outside_the_academic_year_are_rejected(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/academic/school-days', [
            'term_id' => $this->term->id,
            'date' => '2026-08-31',
            'type' => 'school_day',
        ])->assertUnprocessable()->assertJsonValidationErrors('date');

        $this->postJson('/api/v1/academic/school-days/generate', [
            'term_id' => $this->term->id,
            'start_date' => '2026-08-01',
            'end_date' => '2026-08-07',
            'weekdays' => [1, 2, 3, 4, 5],
        ])->assertUnprocessable()->assertJsonValidationErrors('start_date');
    }

    public function test_calendar_reports_totals_and_counts_per_period(): void
    {
        Sanctum::actingAs($this->admin);

        $first = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 1',
            'sequence' => 1,
            'start_date' => '2026-09-01',
            'end_date' => '2026-09-07',
        ]);
        $second = Period::factory()->create([
            'term_id' => $this->term->id,
            'type' => 'quimester',
            'name' => 'Quimestre 2',
            'sequence' => 2,
            'start_date' => '2026-09-08',
            'end_date' => '2027-01-30',
        ]);

        $dates = [
            ['2026-09-01', 'school_day'],
            ['2026-09-02', 'school_day'],
            ['2026-09-03', 'school_day'],
            ['2026-09-05', 'holiday'],
            ['2026-09-07', 'holiday'],
            ['2026-09-10', 'special'],
        ];

        foreach ($dates as [$date, $type]) {
            SchoolDay::query()->create(['term_id' => $this->term->id, 'date' => $date, 'type' => $type]);
        }

        $this->getJson("/api/v1/academic/terms/{$this->term->id}/calendar")
            ->assertOk()
            ->assertJsonPath('data.totals.school_day', 3)
            ->assertJsonPath('data.totals.holiday', 2)
            ->assertJsonPath('data.totals.special', 1)
            ->assertJsonPath('data.periods.0.id', $first->id)
            ->assertJsonPath('data.periods.0.counts.school_day', 3)
            ->assertJsonPath('data.periods.0.counts.holiday', 2)
            ->assertJsonPath('data.periods.0.counts.special', 0)
            ->assertJsonPath('data.periods.1.id', $second->id)
            ->assertJsonPath('data.periods.1.counts.school_day', 0)
            ->assertJsonPath('data.periods.1.counts.holiday', 0)
            ->assertJsonPath('data.periods.1.counts.special', 1);
    }

    public function test_teacher_can_view_the_calendar_but_not_manage_it(): void
    {
        Sanctum::actingAs($this->teacher);

        $this->getJson("/api/v1/academic/terms/{$this->term->id}/calendar")->assertOk();
        $this->getJson('/api/v1/academic/school-days')->assertOk();

        $this->postJson('/api/v1/academic/school-days', [
            'term_id' => $this->term->id,
            'date' => '2026-10-09',
            'type' => 'school_day',
        ])->assertForbidden();

        $this->postJson('/api/v1/academic/school-days/generate', [
            'term_id' => $this->term->id,
            'start_date' => '2026-09-01',
            'end_date' => '2026-09-07',
            'weekdays' => [1],
        ])->assertForbidden();
    }
}
