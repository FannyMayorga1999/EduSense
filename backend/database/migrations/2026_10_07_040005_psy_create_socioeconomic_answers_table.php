<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('psy_socioeconomic_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_id')->constrained('psy_socioeconomic_forms')->cascadeOnDelete();
            $table->foreignId('field_id')->constrained('psy_form_fields')->cascadeOnDelete();
            $table->unsignedInteger('group_index')->default(0);
            $table->json('value');
            $table->timestamps();

            $table->index(['form_id', 'field_id', 'group_index'], 'psy_socioeconomic_answers_lookup');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('psy_socioeconomic_answers');
    }
};
