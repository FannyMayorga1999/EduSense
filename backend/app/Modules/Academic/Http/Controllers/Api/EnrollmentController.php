<?php

namespace App\Modules\Academic\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Modules\Academic\Http\Requests\BulkEnrollmentRequest;
use App\Modules\Academic\Http\Requests\StoreEnrollmentRequest;
use App\Modules\Academic\Http\Requests\UpdateEnrollmentRequest;
use App\Modules\Academic\Models\Enrollment;
use App\Modules\Academic\Models\Parallel;
use App\Modules\Academic\Services\EnrollmentService;
use App\Modules\Administration\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * CRUD of enrollments.
 */
class EnrollmentController extends Controller
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly EnrollmentService $enrollments,
    ) {}

    /**
     * Paginated list of enrollments for a term.
     */
    public function index(Request $request): JsonResponse
    {
        $enrollments = $this->paginateQuery(
            $request,
            Enrollment::query()
                ->with(['student:id,first_name,last_name,document_number', 'course:id,name', 'term:id,name'])
                ->when($request->filled('term_id'), fn ($query) => $query->where('term_id', $request->integer('term_id')))
                ->when($request->filled('course_id'), fn ($query) => $query->where('course_id', $request->integer('course_id')))
                ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')->toString()))
                ->orderByDesc('created_at')
        );

        return $this->success($enrollments);
    }

    /**
     * Enrolls a student.
     */
    public function store(StoreEnrollmentRequest $request): JsonResponse
    {
        $data = $request->validated();

        $exists = Enrollment::query()
            ->where('student_id', $data['student_id'])
            ->where('term_id', $data['term_id'])
            ->exists();

        if ($exists) {
            return $this->error('The student is already enrolled in that term.', 422);
        }

        $enrollment = $this->enrollments->create($data);

        $this->audit->record('enrollments.create', 'academic', ['enrollment_id' => $enrollment->id]);

        return $this->success($enrollment->load(['student:id,first_name,last_name', 'course:id,name', 'term:id,name']), 'Enrollment created.', 201);
    }

    /**
     * Returns an enrollment.
     */
    public function show(Enrollment $enrollment): JsonResponse
    {
        return $this->success($enrollment->load(['student:id,first_name,last_name,document_number', 'course:id,name', 'term:id,name']));
    }

    /**
     * Bulk assigns a parallel to several students of a course and term.
     */
    public function bulk(BulkEnrollmentRequest $request): JsonResponse
    {
        $data = $request->validated();

        $result = $this->enrollments->bulkAssign(
            (int) $data['course_id'],
            (int) $data['term_id'],
            $data['parallel_id'],
            $data['student_ids'],
        );

        $this->audit->record('enrollments.bulk', 'academic', $result);

        return $this->success($result, 'Bulk assignment finished.');
    }

    /**
     * Roster of the students assigned to a parallel.
     */
    public function roster(Request $request): JsonResponse
    {
        $parallel = Parallel::query()
            ->with(['course:id,name', 'term:id,name'])
            ->findOrFail($request->integer('parallel_id'));

        $enrollments = $parallel->enrollments()
            ->with('student:id,first_name,last_name,document_number')
            ->where('status', 'active')
            ->get()
            ->sortBy([['student.last_name', 'asc'], ['student.first_name', 'asc']]);

        return $this->success([
            'parallel' => $parallel,
            'students' => $enrollments->map(fn (Enrollment $enrollment) => [
                'id' => $enrollment->student->id,
                'first_name' => $enrollment->student->first_name,
                'last_name' => $enrollment->student->last_name,
                'document_number' => $enrollment->student->document_number,
            ])->values(),
            'total' => $enrollments->count(),
        ]);
    }

    /**
     * Updates an enrollment (e.g. retire or complete it).
     */
    public function update(UpdateEnrollmentRequest $request, Enrollment $enrollment): JsonResponse
    {
        $this->enrollments->update($enrollment, $request->validated());

        $this->audit->record('enrollments.update', 'academic', ['enrollment_id' => $enrollment->id]);

        return $this->success($enrollment->fresh(['student:id,first_name,last_name', 'course:id,name', 'term:id,name']), 'Enrollment updated.');
    }

    /**
     * Deletes an enrollment.
     */
    public function destroy(Enrollment $enrollment): JsonResponse
    {
        $enrollment->delete();

        $this->audit->record('enrollments.delete', 'academic', ['enrollment_id' => $enrollment->id]);

        return $this->success(message: 'Enrollment deleted.');
    }
}
