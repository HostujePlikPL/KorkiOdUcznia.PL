<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Badge extends Model
{
    public const SLUG_CEO = 'ceo';

    public const SLUG_ADMIN_TEAM = 'admin_team';

    public const SLUG_BETA_TESTER = 'beta_tester';

    public const SLUG_ONE_YEAR = 'one_year';

    public const SLUG_PIONEER = 'pioneer';

    public const SLUG_VERIFIED_TUTOR = 'verified_tutor';

    public const SLUG_MENTOR_PRO = 'mentor_pro';

    public const SLUG_TOP_RATED = 'top_rated';

    public const SLUG_FIRST_LESSON = 'first_lesson';

    public const SLUG_AUTHOR_PRO = 'author_pro';

    public const SLUG_COMMUNITY_HELPER = 'community_helper';

    protected $fillable = [
        'slug',
        'name',
        'description',
        'icon',
        'color',
        'category',
        'rarity',
        'is_automatic',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_automatic' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_badges')
            ->withPivot(['awarded_at', 'awarded_by', 'note', 'is_featured'])
            ->withTimestamps();
    }
}
