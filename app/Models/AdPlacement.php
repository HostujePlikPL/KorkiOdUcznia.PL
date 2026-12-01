<?php

namespace App\Models;

use App\Services\SafeUploadService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class AdPlacement extends Model
{
    public const SLOT_HOME_BANNER = 'home_banner';

    public const SLOT_MARKETPLACE_SIDEBAR = 'marketplace_sidebar';

    public const SLOT_COMMUNITY_FEED = 'community_feed';

    public const SLOT_STUDENT_DASHBOARD = 'student_dashboard';

    protected $fillable = [
        'title',
        'slot_key',
        'ad_type',
        'badge_text',
        'description',
        'cta_text',
        'target_url',
        'image_path',
        'custom_html',
        'accent_color',
        'impressions_count',
        'clicks_count',
        'sort_order',
        'is_active',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'impressions_count' => 'integer',
            'clicks_count' => 'integer',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function scopeCurrentlyActive(Builder $query): Builder
    {
        return $query
            ->where('is_active', true)
            ->where(fn (Builder $q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
            ->where(fn (Builder $q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', now()));
    }

    public function getImageUrlAttribute(): ?string
    {
        return SafeUploadService::publicUrl($this->image_path);
    }

    /**
     * @return array<string, mixed>
     */
    public function toFrontendArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slot_key' => $this->slot_key,
            'ad_type' => $this->ad_type,
            'badge_text' => $this->badge_text,
            'description' => $this->description,
            'cta_text' => $this->cta_text,
            'target_url' => $this->target_url,
            'image_url' => $this->image_url,
            'custom_html' => $this->custom_html,
            'accent_color' => $this->accent_color,
            'click_track_url' => route('ads.click', $this->id),
        ];
    }
}
