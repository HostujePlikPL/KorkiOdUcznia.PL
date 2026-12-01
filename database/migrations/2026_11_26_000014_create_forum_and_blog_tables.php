<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            $table->string('difficulty', 32)->default('srednie')->after('grade_level'); // latwe, srednie, trudne
            $table->boolean('is_urgent')->default(false)->after('difficulty');
        });

        Schema::table('answers', function (Blueprint $table) {
            $table->string('answer_type', 32)->default('solution')->after('body'); // solution, hint
        });

        Schema::create('blog_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->restrictOnDelete();
            $table->string('title', 200);
            $table->string('slug', 230)->unique();
            $table->string('excerpt', 400);
            $table->longText('content');
            $table->string('cover_image_path')->nullable();
            $table->string('difficulty_level', 32)->default('sredni'); // podstawowy, sredni, rozszerzony
            $table->unsignedSmallInteger('reading_time_minutes')->default(5);
            $table->json('tags')->nullable();
            $table->unsignedInteger('views_count')->default(0);
            $table->unsignedInteger('likes_count')->default(0);
            $table->unsignedInteger('comments_count')->default(0);
            $table->boolean('is_featured')->default(false);
            $table->string('status', 32)->default('published'); // published, hidden
            $table->timestamps();
            $table->softDeletes();

            $table->index(['subject_id', 'status', 'created_at']);
            $table->index(['is_featured', 'status']);
        });

        Schema::create('forum_topics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained('subjects')->nullOnDelete();
            $table->string('category', 64)->default('dyskusja')->index(); // dyskusja, matura_egzaminy, notatki_materialy, metody_nauki, studia_kariera
            $table->string('title', 200);
            $table->string('slug', 230)->unique();
            $table->longText('body');
            $table->unsignedInteger('views_count')->default(0);
            $table->unsignedInteger('replies_count')->default(0);
            $table->unsignedInteger('likes_count')->default(0);
            $table->boolean('is_pinned')->default(false);
            $table->boolean('is_locked')->default(false);
            $table->string('status', 32)->default('open'); // open, hidden
            $table->timestamp('last_activity_at')->nullable()->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['category', 'status', 'is_pinned']);
        });

        Schema::create('forum_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('forum_topic_id')->constrained('forum_topics')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->longText('body');
            $table->unsignedInteger('likes_count')->default(0);
            $table->boolean('is_hidden')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['forum_topic_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('forum_posts');
        Schema::dropIfExists('forum_topics');
        Schema::dropIfExists('blog_posts');

        Schema::table('answers', function (Blueprint $table) {
            $table->dropColumn('answer_type');
        });

        Schema::table('questions', function (Blueprint $table) {
            $table->dropColumn(['difficulty', 'is_urgent']);
        });
    }
};
