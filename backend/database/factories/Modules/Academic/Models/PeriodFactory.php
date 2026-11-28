<?php

namespace Database\Factories\Modules\Academic\Models;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Period>
 */
class PeriodFactory extends Factory
{
    protected $model = Period::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'term_id' => AcademicTerm::factory(),
            'parent_id' => null,
            'type' => 'quimester',
            'name' => fake()->unique()->randomElement(['Quimestre 1', 'Quimestre 2', 'Trimestre 1', 'Trimestre 2', 'Trimestre 3']),
            'sequence' => fake()->numberBetween(1, 4),
            'start_date' => fake()->dateTimeBetween('-1 month', 'now')->format('Y-m-d'),
            'end_date' => fake()->dateTimeBetween('+1 month', '+4 months')->format('Y-m-d'),
            'weight' => null,
            'is_active' => true,
        ];
    }

    /**
     * A partial that belongs to the given parent period.
     */
    public function within(Period $parent): static
    {
        return $this->state(fn (array $attributes) => [
            'term_id' => $parent->term_id,
            'parent_id' => $parent->id,
            'type' => 'partial',
            'start_date' => $parent->start_date->format('Y-m-d'),
            'end_date' => $parent->end_date->format('Y-m-d'),
        ]);
    }
}
