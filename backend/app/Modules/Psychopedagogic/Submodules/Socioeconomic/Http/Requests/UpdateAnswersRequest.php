<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Requests;

use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Validation rules for saving/upserting answers of a section.
 */
class UpdateAnswersRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Gate::allows('edit_socioeconomic');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string|ValidationRule>>
     */
    public function rules(): array
    {
        return [
            'section_id' => ['required', 'integer', Rule::exists('psy_form_sections', 'id')],
            'group_index' => ['nullable', 'integer', 'min:0'],
            'answers' => ['required', 'array'],
        ];
    }

    /**
     * Ensures the section belongs to the form template of the current form.
     */
    public function after(): array
    {
        return [
            function ($validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $form = $this->route('form');
                $sectionId = (int) $this->input('section_id');

                $valid = FormSection::query()
                    ->where('id', $sectionId)
                    ->where('form_template_id', $form->template_id)
                    ->exists();

                if (! $valid) {
                    $validator->errors()->add('section_id', 'The section does not belong to this form template.');
                }
            },
        ];
    }
}
