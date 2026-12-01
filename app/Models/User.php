<?php

namespace App\Models;

use App\Services\SafeUploadService;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable([
    'name',
    'email',
    'password',
    'is_active',
    'is_banned',
    'ban_reason',
    'banned_at',
    'last_login_at',
    'date_of_birth',
    'is_minor',
    'guardian_consent_status',
    'guardian_email',
    'guardian_consented_at',
    'points',
    'can_learn',
    'can_teach',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'is_banned' => 'boolean',
            'banned_at' => 'datetime',
            'last_login_at' => 'datetime',
            'date_of_birth' => 'date',
            'is_minor' => 'boolean',
            'guardian_consented_at' => 'datetime',
            'points' => 'integer',
            'can_learn' => 'boolean',
            'can_teach' => 'boolean',
        ];
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class)->withTimestamps();
    }

    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    public function tutorProfile(): HasOne
    {
        return $this->hasOne(TutorProfile::class);
    }

    public function availabilities(): HasMany
    {
        return $this->hasMany(TutorAvailability::class, 'tutor_id');
    }

    public function studentBookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'student_id');
    }

    public function tutorBookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'tutor_id');
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class);
    }

    public function answers(): HasMany
    {
        return $this->hasMany(Answer::class);
    }

    public function reviewsReceived(): HasMany
    {
        return $this->hasMany(Review::class, 'tutor_id');
    }

    public function reviewsWritten(): HasMany
    {
        return $this->hasMany(Review::class, 'student_id');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function favoriteTutors(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites', 'user_id', 'tutor_id')->withTimestamps();
    }

    public function platformNotifications(): HasMany
    {
        return $this->hasMany(PlatformNotification::class, 'user_id');
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(UserActivityLog::class);
    }

    public function adminActivityLogs(): HasMany
    {
        return $this->hasMany(AdminActivityLog::class, 'actor_id');
    }

    public function badges(): BelongsToMany
    {
        return $this->belongsToMany(Badge::class, 'user_badges')
            ->withPivot(['awarded_at', 'awarded_by', 'note', 'is_featured'])
            ->withTimestamps();
    }

    public function hasRole(string $roleSlug): bool
    {
        return $this->roles->contains('slug', $roleSlug);
    }

    /**
     * @param  array<int, string>  $roleSlugs
     */
    public function hasAnyRole(array $roleSlugs): bool
    {
        return $this->roles->whereIn('slug', $roleSlugs)->isNotEmpty();
    }

    public function hasPermission(string $permissionSlug): bool
    {
        if ($this->hasRole(Role::SUPER_ADMIN)) {
            return true;
        }

        $this->loadMissing('roles.permissions');

        foreach ($this->roles as $role) {
            if ($role->permissions->contains('slug', $permissionSlug)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<int, string>
     */
    public function permissionSlugs(): array
    {
        if ($this->hasRole(Role::SUPER_ADMIN)) {
            return Permission::query()->pluck('slug')->all();
        }

        $this->loadMissing('roles.permissions');

        return $this->roles
            ->flatMap(fn (Role $role) => $role->permissions->pluck('slug'))
            ->unique()
            ->values()
            ->all();
    }

    public function isAdminPanelMember(): bool
    {
        return $this->hasAnyRole([Role::SUPER_ADMIN, Role::ADMIN, Role::MODERATOR]);
    }

    public function isMinorRequiringConsent(): bool
    {
        return $this->is_minor && $this->guardian_consent_status !== 'approved';
    }

    public function getAvatarUrlAttribute(): ?string
    {
        $path = $this->profile?->avatar_path;

        if (! $path) {
            return null;
        }

        return SafeUploadService::publicUrl($path);
    }
}
