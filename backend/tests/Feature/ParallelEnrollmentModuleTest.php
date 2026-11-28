<?php

namespace Tests\Feature;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Course;
use App\Modules\Academic\Models\Enrollment;
use App\Modules\Academic\Models\Parallel;
use App\Modules\Academic\Submodules\Students\Models\Student;
use App\Modules\System\Models\User;
use Database\Seeders\BackfillParallelsSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Structured parallels: legacy backfill, CRUD and enrollment assignment.
 */
class ParallelEnrollmentModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $teacher;

    private AcademicTerm $term;

    private Course $course;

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
        $this->course = Course::factory()->create();
    }

    public function test_legacy_parallel_values_are_backfilled(): void
    {
        $otherCourse = Course::factory()->create();

        $legacy = [
            Enrollment::factory()->create(['course_id' => $this->course->id, 'term_id' => $this->term->id, 'parallel' => 'A']),
            Enrollment::factory()->create(['course_id' => $this->course->id, 'term_id' => $this->term->id, 'parallel' => 'B']),
            Enrollment::factory()->create(['course_id' => $this->course->id, 'term_id' => $this->term->id, 'parallel' => 'A']),
            Enrollment::factory()->create(['course_id' => $this->course->id, 'term_id' => $this->term->id, 'parallel' => null]),
            Enrollment::factory()->create(['course_id' => $this->course->id, 'term_id' => $this->term->id, 'parallel' => '']),
            Enrollment::factory()->create(['course_id' => $otherCourse->id, 'term_id' => $this->term->id, 'parallel' => 'A']),
        ];

        $this->seed(BackfillParallelsSeeder::class);

        $this->assertDatabaseCount('aca_parallels', 3);

        $parallelA = Parallel::query()->where('course_id', $this->course->id)->where('name', 'A')->firstOrFail();
        $parallelB = Parallel::query()->where('course_id', $this->course->id)->where('name', 'B')->firstOrFail();
        $otherParallelA = Parallel::query()->where('course_id', $otherCourse->id)->where('name', 'A')->firstOrFail();

        $this->assertSame($this->term->id, $parallelA->term_id);
        $this->assertSame($this->term->id, $otherParallelA->term_id);

        $this->assertSame($parallelA->id, $legacy[0]->fresh()->parallel_id);
        $this->assertSame($parallelB->id, $legacy[1]->fresh()->parallel_id);
        $this->assertSame($parallelA->id, $legacy[2]->fresh()->parallel_id);
        $this->assertNull($legacy[3]->fresh()->parallel_id);
        $this->assertNull($legacy[4]->fresh()->parallel_id);
        $this->assertSame($otherParallelA->id, $legacy[5]->fresh()->parallel_id);

        $this->assertSame('A', $legacy[0]->fresh()->parallel);
        $this->assertSame('B', $legacy[1]->fresh()->parallel);

        $this->seed(BackfillParallelsSeeder::class);

        $this->assertDatabaseCount('aca_parallels', 3);
        $this->assertSame($parallelA->id, $legacy[0]->fresh()->parallel_id);
    }

    public function test_admin_can_create_a_parallel_for_a_course_and_term(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/v1/academic/parallels', [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
            'capacity' => 30,
        ])->assertCreated()
            ->assertJsonPath('data.name', 'A')
            ->assertJsonPath('data.capacity', 30)
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.course.id', $this->course->id);

        $this->getJson("/api/v1/academic/parallels?course_id={$this->course->id}&term_id={$this->term->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data.data')
            ->assertJsonPath('data.data.0.name', 'A')
            ->assertJsonPath('data.data.0.enrollments_count', 0);

        $this->postJson('/api/v1/academic/parallels', [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'B',
        ])->assertCreated()->assertJsonPath('data.capacity', null);
    }

    public function test_duplicate_parallel_names_are_rejected_per_course_and_term(): void
    {
        Sanctum::actingAs($this->admin);

        $payload = [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ];

        $this->postJson('/api/v1/academic/parallels', $payload)->assertCreated();

        $this->postJson('/api/v1/academic/parallels', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->postJson('/api/v1/academic/parallels', [...$payload, 'course_id' => Course::factory()->create()->id])
            ->assertCreated();

        $this->postJson('/api/v1/academic/parallels', [...$payload, 'term_id' => AcademicTerm::factory()->create()->id])
            ->assertCreated();

        $this->assertDatabaseCount('aca_parallels', 3);
    }

    public function test_parallel_can_be_updated_and_deleted(): void
    {
        Sanctum::actingAs($this->admin);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
            'capacity' => 25,
        ]);
        Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'B',
        ]);

        $this->putJson("/api/v1/academic/parallels/{$parallel->id}", [
            'name' => 'C',
            'capacity' => 35,
        ])->assertOk()
            ->assertJsonPath('data.name', 'C')
            ->assertJsonPath('data.capacity', 35);

        $this->putJson("/api/v1/academic/parallels/{$parallel->id}", [
            'name' => 'B',
        ])->assertUnprocessable()->assertJsonValidationErrors('name');

        $this->getJson("/api/v1/academic/parallels/{$parallel->id}")
            ->assertOk()
            ->assertJsonPath('data.name', 'C')
            ->assertJsonPath('data.enrollments_count', 0);

        $this->deleteJson("/api/v1/academic/parallels/{$parallel->id}")->assertOk();

        $this->assertDatabaseMissing('aca_parallels', ['id' => $parallel->id]);
    }

    public function test_teacher_can_view_parallels_but_not_manage_them(): void
    {
        Sanctum::actingAs($this->teacher);

        Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ]);

        $this->getJson('/api/v1/academic/parallels')->assertOk();

        $this->postJson('/api/v1/academic/parallels', [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'B',
        ])->assertForbidden();

        $parallel = Parallel::query()->where('name', 'A')->firstOrFail();

        $this->putJson("/api/v1/academic/parallels/{$parallel->id}", ['name' => 'Z'])->assertForbidden();
        $this->deleteJson("/api/v1/academic/parallels/{$parallel->id}")->assertForbidden();
    }

    public function test_enroll_student_with_parallel_reflects_the_name_in_the_legacy_string(): void
    {
        Sanctum::actingAs($this->admin);

        $student = Student::factory()->create();
        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ]);

        $this->postJson('/api/v1/academic/enrollments', [
            'student_id' => $student->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallel->id,
        ])->assertCreated()
            ->assertJsonPath('data.parallel', 'A')
            ->assertJsonPath('data.parallel_id', $parallel->id);

        $this->assertDatabaseHas('aca_enrollments', [
            'student_id' => $student->id,
            'parallel_id' => $parallel->id,
            'parallel' => 'A',
        ]);
    }

    public function test_student_can_be_reassigned_to_another_parallel_keeping_identity(): void
    {
        Sanctum::actingAs($this->admin);

        $student = Student::factory()->create();
        $parallelA = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ]);
        $parallelB = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'B',
        ]);

        $enrollmentId = $this->postJson('/api/v1/academic/enrollments', [
            'student_id' => $student->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallelA->id,
        ])->assertCreated()->json('data.id');

        $this->putJson("/api/v1/academic/enrollments/{$enrollmentId}", ['parallel_id' => $parallelB->id])
            ->assertOk()
            ->assertJsonPath('data.id', $enrollmentId)
            ->assertJsonPath('data.parallel_id', $parallelB->id)
            ->assertJsonPath('data.parallel', 'B');

        $this->assertDatabaseHas('aca_enrollments', ['id' => $enrollmentId, 'parallel_id' => $parallelB->id]);

        $this->putJson("/api/v1/academic/enrollments/{$enrollmentId}", ['parallel_id' => null])
            ->assertOk()
            ->assertJsonPath('data.parallel_id', null)
            ->assertJsonPath('data.parallel', null);

        $this->assertDatabaseHas('aca_enrollments', ['id' => $enrollmentId, 'parallel_id' => null, 'parallel' => null]);
    }

    public function test_parallel_at_capacity_rejects_new_enrollments(): void
    {
        Sanctum::actingAs($this->admin);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
            'capacity' => 1,
        ]);
        $first = Student::factory()->create();
        $second = Student::factory()->create();

        $this->postJson('/api/v1/academic/enrollments', [
            'student_id' => $first->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallel->id,
        ])->assertCreated();

        $this->postJson('/api/v1/academic/enrollments', [
            'student_id' => $second->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallel->id,
        ])->assertUnprocessable()->assertJsonValidationErrors('parallel_id');

        $this->assertDatabaseCount('aca_enrollments', 1);
    }

    public function test_capacity_check_excludes_the_enrollment_being_moved(): void
    {
        Sanctum::actingAs($this->admin);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
            'capacity' => 1,
        ]);
        $student = Student::factory()->create();

        $enrollmentId = $this->postJson('/api/v1/academic/enrollments', [
            'student_id' => $student->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallel->id,
        ])->assertCreated()->json('data.id');

        $this->putJson("/api/v1/academic/enrollments/{$enrollmentId}", ['parallel_id' => $parallel->id])
            ->assertOk();
    }

    public function test_legacy_bulk_parallel_keeps_string_and_parallel_in_sync(): void
    {
        Sanctum::actingAs($this->admin);

        $this->term->update(['is_current' => true]);

        $student = Student::factory()->create();
        Enrollment::factory()->create([
            'student_id' => $student->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
        ]);

        $this->postJson('/api/v1/students/bulk-parallel', [
            'student_ids' => [$student->id],
            'parallel' => 'C',
        ])->assertOk()->assertJsonPath('data.updated', 1);

        $parallel = Parallel::query()->where('name', 'C')->where('course_id', $this->course->id)->where('term_id', $this->term->id)->firstOrFail();

        $this->assertDatabaseHas('aca_enrollments', [
            'student_id' => $student->id,
            'parallel' => 'C',
            'parallel_id' => $parallel->id,
        ]);

        $this->postJson('/api/v1/students/bulk-parallel', [
            'student_ids' => [$student->id],
            'parallel' => null,
        ])->assertOk();

        $this->assertDatabaseHas('aca_enrollments', [
            'student_id' => $student->id,
            'parallel' => null,
            'parallel_id' => null,
        ]);
    }

    public function test_bulk_assignment_creates_reassigns_and_reports_failures(): void
    {
        Sanctum::actingAs($this->admin);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ]);

        $freshStudent = Student::factory()->create();
        $existingStudent = Student::factory()->create();
        Enrollment::factory()->create([
            'student_id' => $existingStudent->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
        ]);

        $otherCourse = Course::factory()->create();
        $otherCourseStudent = Student::factory()->create();
        Enrollment::factory()->create([
            'student_id' => $otherCourseStudent->id,
            'course_id' => $otherCourse->id,
            'term_id' => $this->term->id,
            'status' => 'active',
        ]);

        $this->postJson('/api/v1/academic/enrollments/bulk', [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'parallel_id' => $parallel->id,
            'student_ids' => [$freshStudent->id, $existingStudent->id, $otherCourseStudent->id],
        ])->assertOk()
            ->assertJsonPath('data.created', 1)
            ->assertJsonPath('data.updated', 1)
            ->assertJsonPath('data.failed', 1)
            ->assertJsonPath('data.errors.0.student_id', $otherCourseStudent->id);

        $this->assertDatabaseHas('aca_enrollments', [
            'student_id' => $freshStudent->id,
            'course_id' => $this->course->id,
            'parallel_id' => $parallel->id,
            'parallel' => 'A',
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('aca_enrollments', [
            'student_id' => $existingStudent->id,
            'parallel_id' => $parallel->id,
            'parallel' => 'A',
        ]);
    }

    public function test_bulk_assignment_reports_capacity_exceeded_per_student(): void
    {
        Sanctum::actingAs($this->admin);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
            'capacity' => 1,
        ]);

        $first = Student::factory()->create();
        $second = Student::factory()->create();

        $this->postJson('/api/v1/academic/enrollments/bulk', [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'parallel_id' => $parallel->id,
            'student_ids' => [$first->id, $second->id],
        ])->assertOk()
            ->assertJsonPath('data.created', 1)
            ->assertJsonPath('data.failed', 1)
            ->assertJsonPath('data.errors.0.student_id', $second->id)
            ->assertJsonPath('data.errors.0.message', "The parallel 'A' has reached its capacity.");

        $this->assertDatabaseCount('aca_enrollments', 1);
    }

    public function test_roster_lists_active_students_of_a_parallel_ordered_by_last_name(): void
    {
        Sanctum::actingAs($this->admin);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ]);

        $zeta = Student::factory()->create(['first_name' => 'Zoe', 'last_name' => 'Zeta']);
        $alpha = Student::factory()->create(['first_name' => 'Ana', 'last_name' => 'Alpha']);
        $retired = Student::factory()->create(['first_name' => 'Reti', 'last_name' => 'Rad']);

        Enrollment::factory()->create([
            'student_id' => $zeta->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallel->id,
        ]);
        Enrollment::factory()->create([
            'student_id' => $alpha->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'active',
            'parallel_id' => $parallel->id,
        ]);
        Enrollment::factory()->create([
            'student_id' => $retired->id,
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'status' => 'retired',
            'parallel_id' => $parallel->id,
        ]);

        $this->getJson('/api/v1/academic/enrollments/roster?parallel_id='.$parallel->id)
            ->assertOk()
            ->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.students.0.id', $alpha->id)
            ->assertJsonPath('data.students.1.id', $zeta->id);
    }

    public function test_roster_requires_the_view_permission_and_bulk_the_manage_permission(): void
    {
        Sanctum::actingAs($this->teacher);

        $parallel = Parallel::factory()->create([
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'name' => 'A',
        ]);

        $this->getJson('/api/v1/academic/enrollments/roster?parallel_id='.$parallel->id)->assertOk();

        $this->postJson('/api/v1/academic/enrollments/bulk', [
            'course_id' => $this->course->id,
            'term_id' => $this->term->id,
            'parallel_id' => $parallel->id,
            'student_ids' => [Student::factory()->create()->id],
        ])->assertForbidden();
    }
}
