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
        Schema::create('psy_form_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('section_id')->constrained('psy_form_sections')->cascadeOnDelete();
            $table->string('key', 60);
            $table->string('label_key', 100);
            $table->string('type', 30);
            $table->json('options')->nullable();
            $table->json('rules')->nullable();
            $table->boolean('is_required')->default(false);
            $table->string('help_text', 255)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['section_id', 'key']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('psy_form_fields');
    }
};
