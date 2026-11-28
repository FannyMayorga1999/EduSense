<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Template that defines the structure of a database-driven form.
 *
 * @property int $id
 * @property string $key
 * @property string $name
 * @property bool $is_active
 */
#[Fillable(['key', 'name', 'is_active'])]
class SocioeconomicFormTemplate extends Model
{
    /**
     * Database table of the model (Psychopedagogic module prefix).
     *
     * @var string
     */
    protected $table = 'psy_form_templates';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * The ordered sections that make up the form.
     *
     * @return HasMany<FormSection, $this>
     */
    public function sections(): HasMany
    {
        return $this->hasMany(FormSection::class, 'form_template_id')->orderBy('sort_order');
    }
}
