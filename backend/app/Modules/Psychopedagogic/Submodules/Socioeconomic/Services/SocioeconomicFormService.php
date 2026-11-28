<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Services;

use App\Modules\Psychopedagogic\Enums\FormFieldType;
use App\Modules\Psychopedagogic\Enums\SocioeconomicFormStatus;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormField;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicAnswer;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicForm;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicFormTemplate;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\In;
use Illuminate\Validation\ValidationException;

/**
 * Business rules for the database-driven socioeconomic form.
 */
class SocioeconomicFormService
{
    private const ALLOWED_RULES = ['required', 'date', 'email', 'numeric', 'integer', 'string', 'boolean'];

    private const ALLOWED_PREFIXES = ['max:', 'min:', 'in:'];

    /**
     * Creates a draft socioeconomic form for a student using the active template.
     */
    public function create(int $studentId): SocioeconomicForm
    {
        $template = SocioeconomicFormTemplate::query()->where('is_active', true)->firstOrFail();

        return SocioeconomicForm::query()->create([
            'student_id' => $studentId,
            'template_id' => $template->id,
            'status' => SocioeconomicFormStatus::Draft->value,
            'submitted_at' => null,
        ]);
    }

    /**
     * Replaces the answers of a section (and optional group) for a form.
     *
     * @param  array<string, mixed>  $answers
     * @return array<int, array{section_id: int, label_key: string, is_repeatable: bool, groups: array<int, array<string, mixed>>}>
     */
    public function upsertAnswers(SocioeconomicForm $form, int $sectionId, ?int $groupIndex, array $answers): array
    {
        $section = FormSection::query()
            ->where('id', $sectionId)
            ->where('form_template_id', $form->template_id)
            ->with('fields')
            ->firstOrFail();

        $groupIndex = $section->is_repeatable ? ($groupIndex ?? 0) : 0;

        $fieldsByKey = $section->fields->keyBy('key');
        $validated = [];

        foreach ($answers as $fieldKey => $value) {
            if (! $fieldsByKey->has($fieldKey)) {
                throw ValidationException::withMessages([
                    "answers.{$fieldKey}" => "The field '{$fieldKey}' is not part of this section.",
                ]);
            }

            $field = $fieldsByKey[$fieldKey];
            $this->validateFieldValue($field, $value);
            $validated[$field->id] = $value;
        }

        SocioeconomicAnswer::query()
            ->where('form_id', $form->id)
            ->where('group_index', $groupIndex)
            ->whereIn('field_id', array_keys($validated))
            ->delete();

        foreach ($validated as $fieldId => $value) {
            $form->answers()->create([
                'field_id' => $fieldId,
                'group_index' => $groupIndex,
                'value' => $value,
            ]);
        }

        return $this->answersGrouped($form);
    }

    /**
     * Marks a form as submitted, validating all required fields first.
     */
    public function submit(SocioeconomicForm $form): void
    {
        $template = SocioeconomicFormTemplate::query()
            ->where('id', $form->template_id)
            ->with(['sections.fields'])
            ->firstOrFail();

        $errors = [];

        foreach ($template->sections as $section) {
            $answers = $form->answers()
                ->whereIn('field_id', $section->fields->pluck('id'))
                ->get()
                ->groupBy('group_index');

            foreach ($section->fields->where('is_required', true) as $field) {
                $hasAnswer = $answers->contains(
                    fn (Collection $groupAnswers) => $groupAnswers->contains('field_id', $field->id)
                );

                if (! $hasAnswer) {
                    $errors["answers.{$field->key}"][] = "The field '{$field->key}' is required.";
                }
            }
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        $form->update([
            'status' => SocioeconomicFormStatus::Submitted->value,
            'submitted_at' => now(),
        ]);
    }

    /**
     * Returns the answers grouped by section and group index.
     *
     * @return array<int, array{section_id: int, label_key: string, is_repeatable: bool, groups: array<int, array<string, mixed>>}>
     */
    public function answersGrouped(SocioeconomicForm $form): array
    {
        $template = SocioeconomicFormTemplate::query()
            ->where('id', $form->template_id)
            ->with(['sections.fields'])
            ->firstOrFail();

        $answers = $form->answers()
            ->with('field')
            ->get()
            ->groupBy(fn (SocioeconomicAnswer $answer) => $answer->field->section_id);

        $result = [];

        foreach ($template->sections as $section) {
            $sectionAnswers = $answers->get($section->id, collect());
            $groups = [];

            foreach ($sectionAnswers->groupBy('group_index') as $index => $group) {
                foreach ($group as $answer) {
                    $groups[$index][$answer->field->key] = $answer->value;
                }
            }

            $result[] = [
                'section_id' => $section->id,
                'label_key' => $section->label_key,
                'is_repeatable' => $section->is_repeatable,
                'groups' => $groups,
            ];
        }

        return $result;
    }

    /**
     * Builds the printable structure of the form: every section with its
     * fields, labels and formatted values.
     *
     * @return array<int, array{label: string, is_repeatable: bool, groups: array<int, array<int, array{label: string, value: string}>>}>
     */
    public function pdfViewData(SocioeconomicForm $form): array
    {
        $template = SocioeconomicFormTemplate::query()
            ->where('id', $form->template_id)
            ->with(['sections.fields'])
            ->firstOrFail();

        $answersBySection = $form->answers()
            ->with('field')
            ->get()
            ->groupBy(fn (SocioeconomicAnswer $answer) => $answer->field->section_id);

        $sections = [];

        foreach ($template->sections as $section) {
            $sectionAnswers = $answersBySection->get($section->id, collect());

            if ($section->is_repeatable) {
                $groups = [];

                foreach ($sectionAnswers->groupBy('group_index') as $group) {
                    $groups[] = $group
                        ->map(fn (SocioeconomicAnswer $answer) => [
                            'label' => $this->humanize($answer->field->label_key),
                            'value' => $this->formatValue($answer->field, $answer->value),
                        ])
                        ->values()
                        ->all();
                }

                $sections[] = [
                    'label' => $this->humanize($section->label_key),
                    'is_repeatable' => true,
                    'groups' => $groups,
                ];

                continue;
            }

            $groupAnswers = $sectionAnswers->where('group_index', 0)->keyBy('field_id');

            $sections[] = [
                'label' => $this->humanize($section->label_key),
                'is_repeatable' => false,
                'groups' => [$section->fields->map(fn (FormField $field) => [
                    'label' => $this->humanize($field->label_key),
                    'value' => $this->formatValue($field, $groupAnswers->get($field->id)?->value),
                ])->values()->all()],
            ];
        }

        return $sections;
    }

    /**
     * Human readable label from a i18n key (`socioeconomic.field.age` → "Age").
     */
    private function humanize(string $labelKey): string
    {
        $segments = explode('.', $labelKey);

        return ucwords(str_replace('_', ' ', end($segments)));
    }

    /**
     * Formats a stored answer for the PDF document.
     */
    private function formatValue(FormField $field, mixed $value): string
    {
        if ($value === null || $value === '' || $value === []) {
            return '—';
        }

        return match (FormFieldType::tryFrom($field->type)) {
            FormFieldType::Boolean => $value ? 'Sí' : 'No',
            FormFieldType::Date => $this->formatDate($value),
            FormFieldType::Currency => number_format((float) $value, 2),
            FormFieldType::Select, FormFieldType::Radio => $this->humanizeOption($value),
            FormFieldType::Multiselect, FormFieldType::Checkbox => collect((array) $value)
                ->map(fn ($option) => $this->humanizeOption($option))
                ->implode(', '),
            default => (string) $value,
        };
    }

    /**
     * Formats an option value (`seguro_publico` → "Seguro publico").
     */
    private function humanizeOption(mixed $value): string
    {
        return ucwords(str_replace('_', ' ', (string) $value));
    }

    /**
     * Formats a date value as dd/mm/yyyy when parseable.
     */
    private function formatDate(mixed $value): string
    {
        try {
            return Carbon::parse($value)->format('d/m/Y');
        } catch (\Throwable) {
            return (string) $value;
        }
    }

    /**
     * Validates a single field value against its whitelisted rules and type.
     *
     * @param  mixed  $value
     */
    private function validateFieldValue(FormField $field, $value): void
    {
        $validator = Validator::make(
            [$field->key => $value],
            [$field->key => $this->buildRules($field)],
        );

        if ($validator->fails()) {
            throw ValidationException::withMessages([
                "answers.{$field->key}" => $validator->errors()->first($field->key),
            ]);
        }
    }

    /**
     * Builds Laravel validation rules from the field definition whitelist.
     *
     * @return array<int, string|In>
     */
    private function buildRules(FormField $field): array
    {
        $rules = [];

        foreach ($field->rules ?? [] as $rule) {
            $rule = (string) $rule;

            if (in_array($rule, self::ALLOWED_RULES, true)) {
                $rules[] = $rule;

                continue;
            }

            foreach (self::ALLOWED_PREFIXES as $prefix) {
                if (! str_starts_with($rule, $prefix)) {
                    continue;
                }

                if ($prefix === 'in:') {
                    $allowed = array_map('trim', explode(',', substr($rule, strlen($prefix))));
                    $rules[] = static function ($attribute, $value, $fail) use ($allowed): void {
                        foreach ((array) $value as $item) {
                            if (! in_array($item, $allowed, true)) {
                                $fail('The selected value is invalid.');
                                break;
                            }
                        }
                    };
                } else {
                    $rules[] = $rule;
                }

                break;
            }
        }

        $rules = array_merge($rules, $this->typeRules($field));

        if ($field->is_required) {
            $rules[] = 'required';
        } else {
            $rules[] = 'nullable';
        }

        return $rules;
    }

    /**
     * Type-driven validation rules.
     *
     * @return array<int, string|In>
     */
    private function typeRules(FormField $field): array
    {
        return match (FormFieldType::tryFrom($field->type)) {
            FormFieldType::Number => ['integer'],
            FormFieldType::Decimal => ['numeric'],
            FormFieldType::Boolean => ['boolean'],
            FormFieldType::Email => ['email'],
            FormFieldType::Date => ['date'],
            FormFieldType::Select, FormFieldType::Radio => [Rule::in($field->options ?? [])],
            FormFieldType::Multiselect, FormFieldType::Checkbox => ['array'],
            default => [],
        };
    }
}
