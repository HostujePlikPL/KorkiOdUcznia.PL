<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class PlatformSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'type',
        'group',
        'description',
    ];

    /**
     * @return array<string, mixed>
     */
    public static function getAll(): array
    {
        return Cache::remember('platform_settings_all', 300, function () {
            return self::query()->get()->keyBy('key')->map(fn (self $setting) => $setting->castedValue())->all();
        });
    }

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $settings = self::getAll();

        return $settings[$key] ?? $default;
    }

    public static function setValue(string $key, mixed $value, string $type = 'string', string $group = 'general', ?string $description = null): void
    {
        $storedValue = is_array($value) ? json_encode($value) : (is_bool($value) ? ($value ? '1' : '0') : (string) $value);

        self::updateOrCreate(
            ['key' => $key],
            [
                'value' => $storedValue,
                'type' => $type,
                'group' => $group,
                'description' => $description,
            ]
        );

        Cache::forget('platform_settings_all');
    }

    public static function clearCache(): void
    {
        Cache::forget('platform_settings_all');
    }

    public function castedValue(): mixed
    {
        return match ($this->type) {
            'integer' => (int) $this->value,
            'decimal', 'float' => (float) $this->value,
            'boolean' => filter_var($this->value, FILTER_VALIDATE_BOOLEAN),
            'json' => json_decode((string) $this->value, true),
            default => $this->value,
        };
    }
}
