<?php

namespace App\Http\Controllers;

use App\Models\TutorProfile;
use App\Services\StripeConnectService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class StripeWebhookController extends Controller
{
    public function handle(Request $request, StripeConnectService $stripe): JsonResponse
    {
        $payload = $request->getContent();
        $signature = (string) $request->header('Stripe-Signature', '');
        $secret = (string) config('services.stripe.webhook_secret');

        if ($secret !== '') {
            try {
                $event = $stripe->verifyWebhookSignature($payload, $signature, $secret);
            } catch (Throwable $e) {
                return response()->json(['error' => $e->getMessage()], 400);
            }
        } else {
            $event = json_decode($payload, true);
            if (! is_array($event)) {
                return response()->json(['error' => 'Invalid payload'], 400);
            }
        }

        $type = $event['type'] ?? '';
        $object = $event['data']['object'] ?? [];

        if ($type === 'checkout.session.completed' && is_array($object)) {
            PaymentController::fulfillCheckoutSession($object);
        } elseif ($type === 'account.updated' && is_array($object) && ! empty($object['id'])) {
            $profile = TutorProfile::where('stripe_account_id', $object['id'])->first();
            if ($profile) {
                $stripe->applyAccountPayload($profile, $object);
            }
        }

        return response()->json(['received' => true]);
    }
}
