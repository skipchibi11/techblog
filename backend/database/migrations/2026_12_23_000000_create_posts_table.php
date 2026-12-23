<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->mediumText('body')->comment('Markdown');
            $table->string('status', 20)->default('draft')->comment('draft / published');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            // 公開記事の一覧（status で絞り込み、published_at の降順）用
            $table->index(['status', 'published_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('posts');
    }
};
