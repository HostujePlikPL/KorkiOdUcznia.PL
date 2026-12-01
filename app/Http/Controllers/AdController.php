<?php

namespace App\Http\Controllers;

use App\Models\AdPlacement;
use Illuminate\Http\RedirectResponse;

class AdController extends Controller
{
    public function click(AdPlacement $ad): RedirectResponse
    {
        if ($ad->is_active) {
            $ad->increment('clicks_count');
        }

        $target = $ad->target_url ?: route('tutors.index');

        if (str_starts_with($target, 'http://') || str_starts_with($target, 'https://')) {
            return redirect()->away($target);
        }

        return redirect($target);
    }
}
