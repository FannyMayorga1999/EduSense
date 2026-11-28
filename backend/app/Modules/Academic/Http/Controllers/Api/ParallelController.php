<?php

namespace App\Modules\Academic\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Modules\Academic\Http\Requests\StoreParallelRequest;
use App\Modules\Academic\Http\Requests\UpdateParallelRequest;
use App\Modules\Academic\Models\Parallel;
use App\Modules\Administration\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * CRUD of the structured parallels of a course within an academic term.
 */
class ParallelController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    /**
     * Paginated list of parallels with their course and enrolled count.
     */
    public function index(Request $request): JsonResponse
    {
        $parallels = $this->paginateQuery(
            $request,
            Parallel::query()
                ->with('course:id,name')
                ->withCount('enrollments')
                ->when($request->filled('course_id'), fn ($query) => $query->where('course_id', $request->integer('course_id')))
                ->when($request->filled('term_id'), fn ($query) => $query->where('term_id', $request->integer('term_id')))
                ->when($request->filled('is_active'), fn ($query) => $query->where('is_active', $request->boolean('is_active')))
                ->orderBy('name'),
        );

        return $this->success($parallels);
    }

    /**
     * Creates a parallel for a course and academic term.
     */
    public function store(StoreParallelRequest $request): JsonResponse
    {
        $parallel = Parallel::query()->create($request->validated());

        $this->audit->record('parallels.create', 'academic', ['parallel_id' => $parallel->id]);

        return $this->success($parallel->refresh()->load('course:id,name'), 'Parallel created.', 201);
    }

    /**
     * Returns a parallel with its enrollments count.
     */
    public function show(Parallel $parallel): JsonResponse
    {
        return $this->success($parallel->load('course:id,name', 'term:id,name')->loadCount('enrollments'));
    }

    /**
     * Updates a parallel (name, capacity or active state).
     */
    public function update(UpdateParallelRequest $request, Parallel $parallel): JsonResponse
    {
        $parallel->update($request->validated());

        $this->audit->record('parallels.update', 'academic', ['parallel_id' => $parallel->id]);

        return $this->success($parallel->fresh('course:id,name'), 'Parallel updated.');
    }

    /**
     * Deletes a parallel (enrollments keep their legacy parallel string).
     */
    public function destroy(Parallel $parallel): JsonResponse
    {
        $parallel->delete();

        $this->audit->record('parallels.delete', 'academic', ['parallel_id' => $parallel->id]);

        return $this->success(message: 'Parallel deleted.');
    }
}
