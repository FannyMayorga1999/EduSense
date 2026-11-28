<?php

namespace Database\Factories\Modules\Academic\Models;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Course;
use App\Modules\Academic\Models\Parallel;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Parallel>
 */
class ParallelFactory extends Factory
{
    protected $model = Parallel::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'course_id' => Course::factory(),
            'term_id' => AcademicTerm::factory(),
            'name' => fake()->unique()->randomElement(['A', 'B', 'C', 'D', 'E']),
            'capacity' => fake()->numberBetween(25, 40),
            'is_active' => true,
        ];
    }
}
