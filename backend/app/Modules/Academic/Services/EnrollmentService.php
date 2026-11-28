<?php

namespace App\Modules\Academic\Services;

use App\Modules\Academic\Enums\EnrollmentStatus;
use App\Modules\Academic\Models\Enrollment;
use App\Modules\Academic\Models\Parallel;
use Illuminate\Validation\ValidationException;

/**
 * Enrollment operations: dual write of the structured parallel and the legacy
 * string, with capacity enforcement.
 */
class EnrollmentService
{
    /**
     * Creates an enrollment, reflecting the selected parallel in the legacy
     * `parallel` column.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Enrollment
    {
        $data['enrolled_at'] ??= now()->toDateString();
        $data = array_replace(
            $data,
            $this->parallelFields($data['course_id'], $data['term_id'], $data['parallel_id'] ?? null, null),
        );

        return Enrollment::query()->create($data);
    }

    /**
     * Updates an enrollment. When `parallel_id` is present in the payload it is
     * re-resolved (a null value clears the parallel); otherwise the enrollment
     * keeps its current parallel.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(Enrollment $enrollment, array $data): Enrollment
    {
        if (array_key_exists('parallel_id', $data)) {
            $data = array_replace(
                $data,
                $this->parallelFields(
                    $data['course_id'] ?? $enrollment->course_id,
                    $data['term_id'] ?? $enrollment->term_id,
                    $data['parallel_id'],
                    $enrollment->id,
                ),
            );
        }

        $enrollment->fill($data)->save();

        return $enrollment;
    }

    /**
     * Resolves the parallel fields (FK + legacy string) of an enrollment.
     *
     * @return array{parallel_id: int|null, parallel: string|null}
     */
    protected function parallelFields(int $courseId, int $termId, ?int $parallelId, ?int $excludeEnrollmentId): array
    {
        if ($parallelId === null) {
            return ['parallel_id' => null, 'parallel' => null];
        }

        $parallel = Parallel::query()->findOrFail($parallelId);

        if ($parallel->course_id !== $courseId || $parallel->term_id !== $termId) {
            throw ValidationException::withMessages([
                'parallel_id' => "The parallel '{$parallel->name}' does not belong to the selected course and academic year.",
            ]);
        }

        $this->assertWithinCapacity($parallel, $excludeEnrollmentId);

        return ['parallel_id' => $parallel->id, 'parallel' => $parallel->name];
    }

    /**
     * Rejects the assignment when the parallel has reached its capacity
     * (active enrollments). A null capacity means unlimited.
     */
    protected function assertWithinCapacity(Parallel $parallel, ?int $excludeEnrollmentId): void
    {
        if ($parallel->capacity === null) {
            return;
        }

        $active = $parallel->enrollments()
            ->where('status', EnrollmentStatus::Active->value)
            ->when($excludeEnrollmentId !== null, fn ($query) => $query->where('id', '!=', $excludeEnrollmentId))
            ->count();

        if ($active >= $parallel->capacity) {
            throw ValidationException::withMessages([
                'parallel_id' => "The parallel '{$parallel->name}' has reached its capacity.",
            ]);
        }
    }

    /**
     * Bulk assigns a parallel to several students of a course and term. Students
     * not yet enrolled are created; already enrolled students in the same course
     * are reassigned; enrollments in another course are reported as failures.
     *
     * @param  array<int>  $studentIds
     * @return array{created: int, updated: int, failed: int, errors: array<int, array{student_id: int, message: string}>}
     */
    public function bulkAssign(int $courseId, int $termId, ?int $parallelId, array $studentIds): array
    {
        $created = 0;
        $updated = 0;
        $errors = [];

        foreach ($studentIds as $studentId) {
            $existing = Enrollment::query()
                ->where('student_id', $studentId)
                ->where('term_id', $termId)
                ->first();

            if ($existing !== null && $existing->course_id !== $courseId) {
                $errors[] = [
                    'student_id' => $studentId,
                    'message' => 'The student is already enrolled in another course of that academic year.',
                ];

                continue;
            }

            try {
                if ($existing !== null) {
                    $this->update($existing, ['parallel_id' => $parallelId]);
                    $updated++;
                } else {
                    $this->create([
                        'student_id' => $studentId,
                        'course_id' => $courseId,
                        'term_id' => $termId,
                        'status' => EnrollmentStatus::Active->value,
                        'parallel_id' => $parallelId,
                    ]);
                    $created++;
                }
            } catch (ValidationException $exception) {
                $errors[] = [
                    'student_id' => $studentId,
                    'message' => $exception->validator->errors()->first() ?? $exception->getMessage(),
                ];
            }
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'failed' => count($errors),
            'errors' => $errors,
        ];
    }
}
