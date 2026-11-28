<?php

namespace Database\Seeders;

use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormField;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\FormSection;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicFormTemplate;
use Illuminate\Database\Seeder;

/**
 * Seeds the student socioeconomic form template (3 sections and their
 * fields) with the database-driven structure consumed by the dynamic
 * renderer. Idempotent by template key, section label and field key.
 */
class SocioeconomicFormSeeder extends Seeder
{
    /**
     * The template and its sections with fields.
     *
     * @var array<string, mixed>
     */
    protected array $template = [
        'key' => 'socioeconomic',
        'name' => 'Ficha socioeconómica estudiantil',
        'sections' => [
            [
                'label_key' => 'socioeconomic.section.family_group',
                'sort_order' => 1,
                'is_repeatable' => true,
                'max_repeats' => 12,
                'fields' => [
                    ['key' => 'full_name', 'label_key' => 'socioeconomic.field.full_name', 'type' => 'text', 'is_required' => true, 'rules' => ['required', 'max:150'], 'sort_order' => 1],
                    ['key' => 'relationship', 'label_key' => 'socioeconomic.field.relationship', 'type' => 'select', 'is_required' => true, 'options' => ['padre', 'madre', 'hermano', 'hermana', 'abuelo', 'abuela', 'tutor', 'otro'], 'rules' => ['required', 'in:padre,madre,hermano,hermana,abuelo,abuela,tutor,otro'], 'sort_order' => 2],
                    ['key' => 'age', 'label_key' => 'socioeconomic.field.age', 'type' => 'number', 'is_required' => true, 'rules' => ['required', 'min:0', 'max:130'], 'sort_order' => 3],
                    ['key' => 'occupation', 'label_key' => 'socioeconomic.field.occupation', 'type' => 'text', 'is_required' => false, 'rules' => ['max:120'], 'sort_order' => 4],
                    ['key' => 'phone', 'label_key' => 'socioeconomic.field.phone', 'type' => 'phone', 'is_required' => false, 'rules' => ['max:20'], 'sort_order' => 5],
                ],
            ],
            [
                'label_key' => 'socioeconomic.section.economy_housing',
                'sort_order' => 2,
                'is_repeatable' => false,
                'max_repeats' => null,
                'fields' => [
                    ['key' => 'housing_type', 'label_key' => 'socioeconomic.field.housing_type', 'type' => 'select', 'is_required' => true, 'options' => ['casa', 'departamento', 'habitacion', 'pieza', 'otro'], 'rules' => ['required', 'in:casa,departamento,habitacion,pieza,otro'], 'sort_order' => 1],
                    ['key' => 'housing_tenure', 'label_key' => 'socioeconomic.field.housing_tenure', 'type' => 'select', 'is_required' => true, 'options' => ['propia', 'arrendada', 'prestada', 'hipotecada'], 'rules' => ['required', 'in:propia,arrendada,prestada,hipotecada'], 'sort_order' => 2],
                    ['key' => 'household_members', 'label_key' => 'socioeconomic.field.household_members', 'type' => 'number', 'is_required' => true, 'rules' => ['required', 'min:1', 'max:30'], 'sort_order' => 3],
                    ['key' => 'monthly_income', 'label_key' => 'socioeconomic.field.monthly_income', 'type' => 'currency', 'is_required' => false, 'rules' => ['min:0'], 'sort_order' => 4],
                    ['key' => 'economic_status', 'label_key' => 'socioeconomic.field.economic_status', 'type' => 'select', 'is_required' => true, 'options' => ['estable', 'regular', 'dificil', 'critica'], 'rules' => ['required', 'in:estable,regular,dificil,critica'], 'sort_order' => 5],
                    ['key' => 'basic_services', 'label_key' => 'socioeconomic.field.basic_services', 'type' => 'multiselect', 'is_required' => true, 'options' => ['agua', 'luz', 'alcantarillado', 'gas', 'internet'], 'rules' => ['required', 'in:agua,luz,alcantarillado,gas,internet'], 'sort_order' => 6],
                ],
            ],
            [
                'label_key' => 'socioeconomic.section.health_background',
                'sort_order' => 3,
                'is_repeatable' => false,
                'max_repeats' => null,
                'fields' => [
                    ['key' => 'has_chronic_disease', 'label_key' => 'socioeconomic.field.has_chronic_disease', 'type' => 'boolean', 'is_required' => true, 'rules' => ['required'], 'sort_order' => 1],
                    ['key' => 'chronic_disease_details', 'label_key' => 'socioeconomic.field.chronic_disease_details', 'type' => 'textarea', 'is_required' => false, 'rules' => ['max:500'], 'sort_order' => 2],
                    ['key' => 'allergies', 'label_key' => 'socioeconomic.field.allergies', 'type' => 'textarea', 'is_required' => false, 'rules' => ['max:500'], 'sort_order' => 3],
                    ['key' => 'has_disability', 'label_key' => 'socioeconomic.field.has_disability', 'type' => 'boolean', 'is_required' => true, 'rules' => ['required'], 'sort_order' => 4],
                    ['key' => 'disability_details', 'label_key' => 'socioeconomic.field.disability_details', 'type' => 'text', 'is_required' => false, 'rules' => ['max:300'], 'sort_order' => 5],
                    ['key' => 'health_insurance', 'label_key' => 'socioeconomic.field.health_insurance', 'type' => 'select', 'is_required' => true, 'options' => ['seguro_publico', 'seguro_privado', 'ninguno'], 'rules' => ['required', 'in:seguro_publico,seguro_privado,ninguno'], 'sort_order' => 6],
                ],
            ],
        ],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $template = SocioeconomicFormTemplate::query()->updateOrCreate(
            ['key' => $this->template['key']],
            ['name' => $this->template['name'], 'is_active' => true],
        );

        foreach ($this->template['sections'] as $sectionData) {
            $section = FormSection::query()->updateOrCreate(
                [
                    'form_template_id' => $template->id,
                    'label_key' => $sectionData['label_key'],
                ],
                [
                    'sort_order' => $sectionData['sort_order'],
                    'is_repeatable' => $sectionData['is_repeatable'],
                    'max_repeats' => $sectionData['max_repeats'],
                ],
            );

            foreach ($sectionData['fields'] as $fieldData) {
                FormField::query()->updateOrCreate(
                    [
                        'section_id' => $section->id,
                        'key' => $fieldData['key'],
                    ],
                    [
                        'label_key' => $fieldData['label_key'],
                        'type' => $fieldData['type'],
                        'options' => $fieldData['options'] ?? null,
                        'rules' => $fieldData['rules'],
                        'is_required' => $fieldData['is_required'],
                        'help_text' => $fieldData['help_text'] ?? null,
                        'sort_order' => $fieldData['sort_order'],
                    ],
                );
            }
        }
    }
}
