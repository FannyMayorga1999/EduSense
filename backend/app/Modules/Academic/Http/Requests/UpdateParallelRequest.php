<?php

namespace App\Modules\Academic\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Validation rules for updating a parallel (the course and term are fixed).
 */
class UpdateParallelRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Gate::allows('manage_parallels');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string|ValidationRule>>
     */
    public function rules(): array
    {
        $parallelId = $this->route('parallel')?->id;

        return [
            'name' => [
                'required',
                'string',
                'max:10',
                Rule::unique('aca_parallels', 'name')
                    ->ignore($parallelId)
                    ->where('course_id', $this->route('parallel')?->course_id)
                    ->where('term_id', $this->route('parallel')?->term_id),
            ],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'is_active' => ['boolean'],
        ];
    }
}
