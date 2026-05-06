<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    /**
     * Redirect the user to Google for login.
     */
    public function redirect()
    {
        session(['google_intent' => 'login']);
        return Socialite::driver('google')->redirect();
    }

    /**
     * Redirect the user to Google for registration.
     */
    public function registerRedirect()
    {
        session(['google_intent' => 'register']);
        return Socialite::driver('google')->redirect();
    }

    /**
     * Handle the Google OAuth callback.
     */
    public function callback()
    {
        try {
            $googleUser = Socialite::driver('google')->user();
            $intent = session()->pull('google_intent', 'login'); // pull removes it from session
            $user = User::where('email', $googleUser->email)->first();

            if ($intent === 'register') {
                return $this->handleRegister($googleUser, $user);
            }

            return $this->handleLogin($googleUser, $user);

        } catch (\Exception $e) {
            Log::error('Google OAuth error: ' . $e->getMessage());
            return redirect()->route('login')
                ->with('error', 'Gagal login dengan Google. Silakan coba lagi.');
        }
    }

    /**
     * Handle registration flow via Google.
     */
    private function handleRegister($googleUser, $user)
    {
        if ($user) {
            if (!$user->google_id) {
                $user->update(['google_id' => $googleUser->id]);
            }
            Auth::login($user, true);
            return redirect()->intended(route('dashboard'));
        }

        // Create user directly, phone & address nullable
        $user = User::create([
            'name'              => $googleUser->name,
            'email'             => $googleUser->email,
            'google_id'         => $googleUser->id,
            'password'          => Hash::make(Str::random(24)),
            'email_verified_at' => now(),
            'role'              => 'user',
            'phone'             => null,
            'address'           => null,
        ]);

        Auth::login($user, true);
        return redirect()->intended(route('dashboard'));
    }

    /**
     * Handle login flow via Google.
     */
    private function handleLogin($googleUser, $user)
    {
        if (!$user) {
            return redirect()->route('register')
                ->with('status', 'Akun Google Anda belum terdaftar. Silakan daftar terlebih dahulu.');
        }

        // Link Google ID if not yet set
        if (!$user->google_id) {
            $user->update(['google_id' => $googleUser->id]);
        }

        Auth::login($user, true);
        return redirect()->intended(route('dashboard'));
    }
}
