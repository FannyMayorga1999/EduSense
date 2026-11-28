<?php

namespace Database\Seeders;

use App\Modules\Academic\Models\Enrollment;
use App\Modules\Academic\Models\Parallel;
use Illuminate\Database\Seeder;

/**
 * Creates the structured parallels from the legacy free-text `parallel` column
 * and links each enrollment to its parallel. Idempotent: enrollments already
 * linked are skipped and existing parallels are reused.
 */
class BackfillParallelsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $enrollments = Enrollment::query()
            ->whereNotNull('parallel')
            ->where('parallel', '!=', '')
            ->whereNull('parallel_id')
            ->get(['id', 'course_id', 'term_id', 'parallel']);

        $groups = $enrollments->groupBy(
            fn (Enrollment $enrollment) => implode('|', [$enrollment->course_id, $enrollment->term_id, $enrollment->parallel]),
        );

        foreach ($groups as $group) {
            $first = $group->first();

            if ($first->parallel === null || mb_strlen($first->parallel) > 10) {
                continue;
            }

            $parallel = Parallel::query()->firstOrCreate(
                [
                    'course_id' => $first->course_id,
                    'term_id' => $first->term_id,
                    'name' => $first->parallel,
                ],
                ['is_active' => true],
            );

            Enrollment::query()
                ->whereIn('id', $group->pluck('id'))
                ->update(['parallel_id' => $parallel->id]);
        }
    }
}
