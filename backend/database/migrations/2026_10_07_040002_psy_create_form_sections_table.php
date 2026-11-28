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
        Schema::create('psy_form_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_template_id')->constrained('psy_form_templates')->cascadeOnDelete();
            $table->string('label_key', 100);
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_repeatable')->default(false);
            $table->unsignedInteger('max_repeats')->nullable();
            $table->timestamps();

            $table->unique(['form_template_id', 'label_key']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('psy_form_sections');
    }
};
