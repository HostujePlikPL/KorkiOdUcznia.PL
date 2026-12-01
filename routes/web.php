<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdController;
use App\Http\Controllers\Admin\AdminAdController;
use App\Http\Controllers\Admin\AdminBookingController;
use App\Http\Controllers\Admin\AdminCommunityController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminLogController;
use App\Http\Controllers\Admin\AdminReportController;
use App\Http\Controllers\Admin\AdminSettingsController;
use App\Http\Controllers\Admin\AdminSubjectController;
use App\Http\Controllers\Admin\AdminTutorController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\ClassroomController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\ForumController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StripeWebhookController;
use App\Http\Controllers\StudentDashboardController;
use App\Http\Controllers\TutorAvailabilityController;
use App\Http\Controllers\TutorDashboardController;
use App\Http\Controllers\TutorMarketplaceController;
use App\Http\Controllers\TutorPayoutController;
use Illuminate\Support\Facades\Route;

// Publiczne strony platformy
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/tutors', [TutorMarketplaceController::class, 'index'])->name('tutors.index');
Route::get('/tutors/{tutor}', [TutorMarketplaceController::class, 'show'])->whereNumber('tutor')->name('tutors.show');

Route::get('/community', [CommunityController::class, 'index'])->name('community.index');
Route::get('/forum', [ForumController::class, 'index'])->name('forum.index');
Route::get('/blog', [BlogController::class, 'index'])->name('blog.index');
Route::get('/ads/{ad}/click', [AdController::class, 'click'])->name('ads.click');
Route::post('/preferences/display', [AccountController::class, 'updateDisplayPreferences'])->name('preferences.display');
Route::post('/stripe/webhook', [StripeWebhookController::class, 'handle'])->name('stripe.webhook');

// Autoryzacja (goście)
Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store'])->middleware('throttle:10,1')->name('login.store');

    Route::get('/register', [RegisterController::class, 'create'])->name('register');
    Route::post('/register', [RegisterController::class, 'store'])->middleware('throttle:6,1')->name('register.store');

    Route::get('/forgot-password', [PasswordResetController::class, 'showForgotForm'])->name('password.request');
    Route::post('/forgot-password', [PasswordResetController::class, 'sendResetLink'])->middleware('throttle:5,1')->name('password.email');
    Route::get('/reset-password/{token}', [PasswordResetController::class, 'showResetForm'])->name('password.reset');
    Route::post('/reset-password', [PasswordResetController::class, 'reset'])->name('password.update');
});

// Zalogowani użytkownicy
Route::middleware(['auth', 'active'])->group(function () {
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    // Ustawienia konta, avatar, baner, hasło, zgoda opiekuna
    Route::get('/settings/account', [AccountController::class, 'settings'])->name('account.settings');
    Route::put('/settings/account/profile', [AccountController::class, 'updateProfile'])->name('account.profile.update');
    Route::put('/settings/account/preferences', [AccountController::class, 'updatePreferences'])->name('account.preferences.update');
    Route::post('/settings/account/avatar', [AccountController::class, 'updateAvatar'])->name('account.avatar');
    Route::post('/settings/account/cover', [AccountController::class, 'updateCover'])->name('account.cover');
    Route::put('/settings/account/password', [AccountController::class, 'updatePassword'])->name('account.password.update');
    Route::post('/settings/account/guardian-consent', [AccountController::class, 'submitGuardianConsent'])->name('account.guardian-consent');

    // Panel Ucznia
    Route::prefix('student')->name('student.')->group(function () {
        Route::get('/dashboard', [StudentDashboardController::class, 'dashboard'])->name('dashboard');
        Route::get('/lessons', [StudentDashboardController::class, 'lessons'])->name('lessons');
        Route::get('/questions', [StudentDashboardController::class, 'questions'])->name('questions');
        Route::get('/favorites', [StudentDashboardController::class, 'favorites'])->name('favorites');
        Route::post('/favorites/{tutor}', [StudentDashboardController::class, 'toggleFavorite'])->name('favorites.toggle');
        Route::get('/history', [StudentDashboardController::class, 'history'])->name('history');
    });

    // Panel Korepetytora
    Route::prefix('tutor')->name('tutor.')->middleware('role:tutor,admin,super_admin')->group(function () {
        Route::get('/dashboard', [TutorDashboardController::class, 'dashboard'])->name('dashboard');
        Route::get('/profile', [TutorDashboardController::class, 'editProfile'])->name('profile.edit');
        Route::put('/profile', [TutorDashboardController::class, 'updateProfile'])->name('profile.update');
        Route::post('/subjects', [TutorDashboardController::class, 'addSubject'])->name('subjects.add');
        Route::delete('/subjects/{tutorSubject}', [TutorDashboardController::class, 'removeSubject'])->name('subjects.remove');

        Route::get('/calendar', [TutorAvailabilityController::class, 'index'])->name('calendar');
        Route::post('/calendar', [TutorAvailabilityController::class, 'store'])->name('calendar.store');
        Route::post('/calendar/time-settings', [TutorAvailabilityController::class, 'updateTimeSettings'])->name('calendar.time-settings');
        Route::post('/calendar/{availability}/toggle', [TutorAvailabilityController::class, 'toggle'])->name('calendar.toggle');
        Route::delete('/calendar/{availability}', [TutorAvailabilityController::class, 'destroy'])->name('calendar.destroy');

        Route::get('/bookings', [TutorDashboardController::class, 'bookings'])->name('bookings');
        Route::get('/students', [TutorDashboardController::class, 'students'])->name('students');
        Route::get('/earnings', [TutorDashboardController::class, 'earnings'])->name('earnings');
        Route::post('/payouts/connect', [TutorPayoutController::class, 'connect'])->name('payouts.connect');
        Route::get('/payouts/return', [TutorPayoutController::class, 'handleReturn'])->name('payouts.return');
        Route::post('/payouts/dashboard', [TutorPayoutController::class, 'dashboard'])->name('payouts.dashboard');
        Route::post('/payouts/disconnect', [TutorPayoutController::class, 'disconnect'])->name('payouts.disconnect');
        Route::get('/reviews', [TutorDashboardController::class, 'reviews'])->name('reviews');
        Route::post('/reviews/{review}/reply', [TutorDashboardController::class, 'replyToReview'])->name('reviews.reply');
    });

    // Rezerwacje
    Route::prefix('bookings')->name('bookings.')->group(function () {
        Route::post('/', [BookingController::class, 'store'])->middleware('throttle:20,1')->name('store');
        Route::post('/{booking}/confirm', [BookingController::class, 'confirm'])->name('confirm');
        Route::post('/{booking}/complete', [BookingController::class, 'complete'])->name('complete');
        Route::post('/{booking}/no-show', [BookingController::class, 'markNoShow'])->name('no-show');
        Route::post('/{booking}/cancel', [BookingController::class, 'cancel'])->name('cancel');
        Route::post('/{booking}/reschedule', [BookingController::class, 'reschedule'])->name('reschedule');
        Route::post('/{booking}/review', [BookingController::class, 'storeReview'])->name('review');
    });

    // Płatności (Stripe Checkout z podziałem na konto bankowe korepetytora + opcje testowe)
    Route::prefix('payments')->name('payments.')->group(function () {
        Route::post('/bookings/{booking}/pay', [PaymentController::class, 'payLesson'])->name('lesson');
        Route::post('/bookings/{booking}/tip', [PaymentController::class, 'sendTip'])->name('tip');
        Route::post('/promote', [PaymentController::class, 'promoteProfile'])->name('promote');
        Route::get('/stripe/success', [PaymentController::class, 'stripeSuccess'])->name('stripe.success');
        Route::get('/stripe/cancel', [PaymentController::class, 'stripeCancel'])->name('stripe.cancel');
    });

    // Wirtualna klasa (synchronizacja tablicy, zdjęcia, zadania, WebRTC P2P)
    Route::get('/classroom/{token}', [ClassroomController::class, 'show'])->name('classroom.show');
    Route::get('/classroom/{token}/sync', [ClassroomController::class, 'sync'])->name('classroom.sync');
    Route::post('/classroom/{token}/save', [ClassroomController::class, 'saveState'])->name('classroom.save');
    Route::post('/classroom/{token}/upload-image', [ClassroomController::class, 'uploadImage'])->name('classroom.upload-image');
    Route::post('/classroom/{token}/signal', [ClassroomController::class, 'signal'])->name('classroom.signal');
    Route::post('/classroom/{token}/task-sets', [ClassroomController::class, 'storeTaskSet'])->name('classroom.task-sets.store');
    Route::post('/classroom/{token}/complete', [ClassroomController::class, 'completeLesson'])->name('classroom.complete');

    // Wiadomości prywatne + live typing/odczyt
    Route::prefix('messages')->name('messages.')->group(function () {
        Route::get('/', [MessageController::class, 'index'])->name('index');
        Route::post('/start', [MessageController::class, 'start'])->name('start');
        Route::post('/quick-send', [MessageController::class, 'quickSend'])->middleware('throttle:20,1')->name('quick-send');
        Route::get('/{conversation}/live', [MessageController::class, 'live'])->name('live');
        Route::post('/{conversation}/typing', [MessageController::class, 'typing'])->name('typing');
        Route::post('/{conversation}/accept', [MessageController::class, 'acceptRequest'])->name('accept');
        Route::post('/{conversation}/spam', [MessageController::class, 'markSpam'])->name('mark-spam');
        Route::post('/{conversation}/not-spam', [MessageController::class, 'markNotSpam'])->name('not-spam');
        Route::post('/{conversation}', [MessageController::class, 'store'])->middleware('throttle:30,1')->name('store');
        Route::get('/attachments/{message}', [MessageController::class, 'downloadAttachment'])->name('attachment');
        Route::post('/{conversation}/block', [MessageController::class, 'toggleBlock'])->name('block');
    });

    // Społeczność (akcje zalogowanych użytkowników)
    Route::get('/community/create', [CommunityController::class, 'create'])->name('community.create');
    Route::post('/community', [CommunityController::class, 'store'])->middleware('throttle:15,1')->name('community.store');
    Route::post('/community/{question}/answers', [CommunityController::class, 'storeAnswer'])->middleware('throttle:25,1')->name('community.answers.store');
    Route::post('/community/comments', [CommunityController::class, 'storeComment'])->middleware('throttle:30,1')->name('community.comments.store');
    Route::post('/community/answers/{answer}/like', [CommunityController::class, 'toggleLike'])->name('community.answers.like');
    Route::post('/community/{question}/answers/{answer}/best', [CommunityController::class, 'markBestAnswer'])->name('community.answers.best');

    // Blogi i poradniki (akcje zalogowanych użytkowników)
    Route::get('/blog/create', [BlogController::class, 'create'])->name('blog.create');
    Route::post('/blog', [BlogController::class, 'store'])->middleware('throttle:10,1')->name('blog.store');
    Route::post('/blog/{blogPost}/like', [BlogController::class, 'toggleLike'])->name('blog.like');
    Route::post('/blog/{blogPost}/comments', [BlogController::class, 'storeComment'])->middleware('throttle:25,1')->name('blog.comments.store');

    // Forum dyskusyjne (akcje zalogowanych użytkowników)
    Route::get('/forum/create', [ForumController::class, 'create'])->name('forum.create');
    Route::post('/forum', [ForumController::class, 'store'])->middleware('throttle:15,1')->name('forum.store');
    Route::post('/forum/{forumTopic}/posts', [ForumController::class, 'storePost'])->middleware('throttle:30,1')->name('forum.posts.store');
    Route::post('/forum/{forumTopic}/like', [ForumController::class, 'toggleTopicLike'])->name('forum.like');
    Route::post('/forum/posts/{forumPost}/like', [ForumController::class, 'togglePostLike'])->name('forum.posts.like');

    // Powiadomienia (w tym live endpoint) i Zgłoszenia
    Route::get('/live/notifications', [NotificationController::class, 'live'])->name('notifications.live');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');
    Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:15,1')->name('reports.store');

    // Rozbudowany Panel Administratora (z rozdzieleniem uprawnień na Super Admin / Admin / Moderator)
    Route::prefix('admin')->name('admin.')->middleware(['role:super_admin,admin,moderator', 'permission:admin.access'])->group(function () {
        Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');

        Route::middleware('permission:users.view')->group(function () {
            Route::get('/users', [AdminUserController::class, 'index'])->name('users.index');
            Route::get('/users/{user}', [AdminUserController::class, 'show'])->name('users.show');
        });
        Route::middleware('permission:users.manage')->group(function () {
            Route::put('/users/{user}', [AdminUserController::class, 'update'])->name('users.update');
            Route::post('/users/{user}/toggle-active', [AdminUserController::class, 'toggleActive'])->name('users.toggle-active');
            Route::post('/users/{user}/ban', [AdminUserController::class, 'toggleBan'])->name('users.ban');
            Route::post('/users/{user}/badges', [AdminUserController::class, 'grantBadge'])->name('users.badges.grant');
            Route::delete('/users/{user}/badges/{badge}', [AdminUserController::class, 'revokeBadge'])->name('users.badges.revoke');
        });
        Route::put('/users/{user}/roles', [AdminUserController::class, 'updateRoles'])
            ->middleware('permission:users.roles')
            ->name('users.roles');

        Route::middleware('permission:tutors.manage')->group(function () {
            Route::get('/tutors', [AdminTutorController::class, 'index'])->name('tutors.index');
            Route::post('/tutors/{tutorProfile}/verify', [AdminTutorController::class, 'toggleVerify'])->name('tutors.verify');
            Route::post('/tutors/{tutorProfile}/visibility', [AdminTutorController::class, 'toggleVisibility'])->name('tutors.visibility');
        });

        Route::middleware('permission:bookings.manage')->group(function () {
            Route::get('/bookings', [AdminBookingController::class, 'index'])->name('bookings.index');
            Route::post('/bookings/{booking}/status', [AdminBookingController::class, 'updateStatus'])->name('bookings.status');
        });

        Route::middleware('permission:community.moderate')->group(function () {
            Route::get('/community', [AdminCommunityController::class, 'index'])->name('community.index');
            Route::post('/community/questions/{question}/toggle', [AdminCommunityController::class, 'toggleQuestion'])->name('community.questions.toggle');
            Route::delete('/community/questions/{question}', [AdminCommunityController::class, 'deleteQuestion'])->name('community.questions.delete');
            Route::post('/community/answers/{answer}/toggle', [AdminCommunityController::class, 'toggleAnswer'])->name('community.answers.toggle');
            Route::delete('/community/answers/{answer}', [AdminCommunityController::class, 'deleteAnswer'])->name('community.answers.delete');
            Route::delete('/community/comments/{comment}', [AdminCommunityController::class, 'deleteComment'])->name('community.comments.delete');
            Route::post('/community/blogs/{blogPost}/toggle', [AdminCommunityController::class, 'toggleBlogPost'])->name('community.blogs.toggle');
            Route::delete('/community/blogs/{blogPost}', [AdminCommunityController::class, 'deleteBlogPost'])->name('community.blogs.delete');
            Route::post('/community/forum/{forumTopic}/toggle', [AdminCommunityController::class, 'toggleForumTopic'])->name('community.forum.toggle');
            Route::post('/community/forum/{forumTopic}/lock', [AdminCommunityController::class, 'toggleForumLock'])->name('community.forum.lock');
            Route::delete('/community/forum/{forumTopic}', [AdminCommunityController::class, 'deleteForumTopic'])->name('community.forum.delete');
            Route::post('/community/spam-block/{user}', [AdminCommunityController::class, 'blockSpamAuthor'])->name('community.spam-block');
        });

        Route::middleware('permission:subjects.manage')->group(function () {
            Route::get('/subjects', [AdminSubjectController::class, 'index'])->name('subjects.index');
            Route::post('/subjects', [AdminSubjectController::class, 'store'])->name('subjects.store');
            Route::put('/subjects/{subject}', [AdminSubjectController::class, 'update'])->name('subjects.update');
            Route::delete('/subjects/{subject}', [AdminSubjectController::class, 'destroy'])->name('subjects.destroy');
        });

        Route::middleware('permission:reports.manage')->group(function () {
            Route::get('/reports', [AdminReportController::class, 'index'])->name('reports.index');
            Route::put('/reports/{report}', [AdminReportController::class, 'update'])->name('reports.update');
        });

        Route::get('/logs', [AdminLogController::class, 'index'])
            ->middleware('permission:logs.view')
            ->name('logs.index');

        Route::middleware('permission:settings.manage')->group(function () {
            Route::get('/ads', [AdminAdController::class, 'index'])->name('ads.index');
            Route::post('/ads', [AdminAdController::class, 'store'])->name('ads.store');
            Route::post('/ads/{ad}/toggle', [AdminAdController::class, 'toggle'])->name('ads.toggle');
            Route::delete('/ads/{ad}', [AdminAdController::class, 'destroy'])->name('ads.destroy');

            Route::get('/settings', [AdminSettingsController::class, 'index'])->name('settings.index');
            Route::post('/settings', [AdminSettingsController::class, 'update'])->name('settings.update');
        });
    });
});

// Publiczny podgląd pytania, bloga i wątku na forum (po /create, aby uniknąć kolizji slugów!)
Route::get('/community/{slug}', [CommunityController::class, 'show'])->name('community.show');
Route::get('/blog/{slug}', [BlogController::class, 'show'])->name('blog.show');
Route::get('/forum/{slug}', [ForumController::class, 'show'])->name('forum.show');
