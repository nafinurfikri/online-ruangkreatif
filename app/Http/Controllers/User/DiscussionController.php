<?php

// namespace App\Http\Controllers\User;

// use App\Http\Controllers\Controller;
// use App\Models\Discussion;
// use App\Models\Enrollment;
// use App\Models\Kelas;
// use App\Services\ImageService;
// use Illuminate\Http\RedirectResponse;
// use Illuminate\Http\Request;
// use Illuminate\Support\Facades\Storage;
// use Inertia\Inertia;
// use Inertia\Response;



// class DiscussionController extends Controller
// {
//     public function __construct(private readonly ImageService $imageService)
//     {
//     }

//     public function index(Request $request, string $slug): Response
//     {
//         $user = $request->user();

//         // Get the course
//         $kelas = Kelas::query()
//             ->where('slug', $slug)
//             ->firstOrFail();

//         // Check if user is enrolled
//         $enrollment = Enrollment::query()
//             ->where('user_id', $user->id)
//             ->where('kelas_id', $kelas->id)
//             ->where('status', 'active')
//             ->firstOrFail();

//         // Get discussions (only parent discussions, not replies)
//         // $discussions = Discussion::query()
//         //     ->with(['user:id,name,avatar', 'replies'])
//         //     ->where('kelas_id', $kelas->id)
//         //     ->whereNull('parent_id')
//         //     ->latest()
//         //     ->get()
//         //     ->map(function ($discussion) {
//         //         return [
//         //             'id' => $discussion->id,
//         //             'title' => $discussion->title,
//         //             'content' => $discussion->content,
//         //             'image' => $discussion->image ? $this->imageService->url($discussion->image) : null,
//         //             'isResolved' => $discussion->is_resolved,
//         //             'createdAt' => $discussion->created_at->diffForHumans(),
//         //             'user' => [
//         //                 'id' => $discussion->user->id,
//         //                 'name' => $discussion->user->name,
//         //                 'avatar' => $discussion->user->avatar ? $this->imageService->url($discussion->user->avatar) : null,
//         //             ],
//         //             'repliesCount' => $discussion->replies->count(),
//         //         ];
//         //     });
//         $discussions = Discussion::query()
//             ->with([
//                 'user:id,name,avatar',
//                 'replies' => fn($q) => $q
//                     ->with(['user:id,name,avatar', 'replies.user:id,name,avatar'])
//                     ->whereNull('parent_id')
//                     ->latest(),
//             ])
//             ->where('kelas_id', $kelas->id)
//             ->whereNull('parent_id')
//             ->latest()
//             ->get()
//             ->map(function ($discussion) {
//                 return [
//                     'id'           => $discussion->id,
//                     'title'        => $discussion->title,
//                     'content'      => $discussion->content,
//                     'image'        => $discussion->image ? $this->imageService->url($discussion->image) : null,
//                     'isResolved'   => $discussion->is_resolved,
//                     'createdAt'    => $discussion->created_at->diffForHumans(),
//                     'user'         => [
//                         'id'     => $discussion->user->id,
//                         'name'   => $discussion->user->name,
//                         'avatar' => $discussion->user->avatar ? $this->imageService->url($discussion->user->avatar) : null,
//                     ],
//                     'repliesCount' => $discussion->replies->count(),
//                     // ✅ NEW: include replies so the modal can render them
//                     'replies'      => $discussion->replies->map(function ($reply) {
//                         return [
//                             'id'        => $reply->id,
//                             'content'   => $reply->content,
//                             'image'     => $reply->image ? $this->imageService->url($reply->image) : null,
//                             'createdAt' => $reply->created_at->diffForHumans(),
//                             'user'      => [
//                                 'id'     => $reply->user->id,
//                                 'name'   => $reply->user->name,
//                                 'avatar' => $reply->user->avatar ? $this->imageService->url($reply->user->avatar) : null,
//                             ],
//                             'replies'   => $reply->replies->map(function ($sub) {
//                                 return [
//                                     'id'        => $sub->id,
//                                     'content'   => $sub->content,
//                                     'image'     => $sub->image ? $this->imageService->url($sub->image) : null,
//                                     'createdAt' => $sub->created_at->diffForHumans(),
//                                     'user'      => [
//                                         'id'     => $sub->user->id,
//                                         'name'   => $sub->user->name,
//                                         'avatar' => $sub->user->avatar ? $this->imageService->url($sub->user->avatar) : null,
//                                     ],
//                                 ];
//                             }),
//                         ];
//                     }),
//                 ];
//             });

//         return Inertia::render('user/learn/discussion', [
//             'course' => [
//                 'id' => $kelas->id,
//                 'title' => $kelas->title,
//                 'slug' => $kelas->slug,
//             ],
//             'discussions' => $discussions,
//         ]);
//     }
//     /**
//      * ✅ NEW: Show single discussion with replies
//      */
//     public function show(Request $request, string $slug, Discussion $discussion): Response
//     {
//         $user = $request->user();

//         // Get the course
//         $kelas = Kelas::query()
//             ->where('slug', $slug)
//             ->firstOrFail();

//         // Check if user is enrolled
//         $enrollment = Enrollment::query()
//             ->where('user_id', $user->id)
//             ->where('kelas_id', $kelas->id)
//             ->where('status', 'active')
//             ->firstOrFail();

//         // Verify discussion belongs to this course
//         abort_if($discussion->kelas_id !== $kelas->id, 404);

//         // Load discussion with nested replies (recursive)
//         $discussion->load([
//             'user:id,name,avatar',
//             'replies' => fn($query) => $query
//                 ->with(['user:id,name,avatar'])
//                 ->whereNull('parent_id') // Only direct replies
//                 ->latest(),
//             'replies.replies' => fn($query) => $query
//                 ->with('user:id,name,avatar')
//                 ->latest(),
//         ]);

//         // Transform discussion data
//         $discussionData = [
//             'id' => $discussion->id,
//             'title' => $discussion->title,
//             'content' => $discussion->content,
//             'image' => $discussion->image ? $this->imageService->url($discussion->image) : null,
//             'isResolved' => $discussion->is_resolved,
//             'createdAt' => $discussion->created_at->format('d M Y H:i'),
//             'updatedAt' => $discussion->updated_at->format('d M Y H:i'),
//             'user' => [
//                 'id' => $discussion->user->id,
//                 'name' => $discussion->user->name,
//                 'avatar' => $discussion->user->avatar ? $this->imageService->url($discussion->user->avatar) : null,
//             ],
//             'repliesCount' => $discussion->replies()->count(),
//             'replies' => $discussion->replies->map(function ($reply) {
//                 return [
//                     'id' => $reply->id,
//                     'content' => $reply->content,
//                     'image' => $reply->image ? $this->imageService->url($reply->image) : null,
//                     'createdAt' => $reply->created_at->format('d M Y H:i'),
//                     'user' => [
//                         'id' => $reply->user->id,
//                         'name' => $reply->user->name,
//                         'avatar' => $reply->user->avatar ? $this->imageService->url($reply->user->avatar) : null,
//                     ],
//                     'replies' => $reply->replies->map(function ($subReply) {
//                         return [
//                             'id' => $subReply->id,
//                             'content' => $subReply->content,
//                             'image' => $subReply->image ? $this->imageService->url($subReply->image) : null,
//                             'createdAt' => $subReply->created_at->format('d M Y H:i'),
//                             'user' => [
//                                 'id' => $subReply->user->id,
//                                 'name' => $subReply->user->name,
//                                 'avatar' => $subReply->user->avatar ? $this->imageService->url($subReply->user->avatar) : null,
//                             ],
//                         ];
//                     }),
//                 ];
//             }),
//         ];

//         return Inertia::render('user/learn/discussion-show', [ // ✅ New page for single discussion
//             'course' => [
//                 'id' => $kelas->id,
//                 'title' => $kelas->title,
//                 'slug' => $kelas->slug,
//             ],
//             'discussion' => $discussionData,
//         ]);
//     }

//     public function store(Request $request, string $slug): RedirectResponse
//     {
//         $user = $request->user();

//         // Validate request
//         $validated = $request->validate([
//             'title' => 'required|string|max:255',
//             'content' => 'required|string',
//             'image' => 'nullable|image|mimes:jpeg,jpg,png,gif|max:2048',
//         ]);

//         // Get the course
//         $kelas = Kelas::query()
//             ->where('slug', $slug)
//             ->firstOrFail();

//         // Check if user is enrolled
//         $enrollment = Enrollment::query()
//             ->where('user_id', $user->id)
//             ->where('kelas_id', $kelas->id)
//             ->where('status', 'active')
//             ->firstOrFail();

//         // Handle image upload if exists
//         $imagePath = null;
//         if ($request->hasFile('image')) {
//             $imagePath = $request->file('image')->store('discussions', 'public');
//         }

//         // Create discussion
//         Discussion::create([
//             'kelas_id' => $kelas->id,
//             'user_id' => $user->id,
//             'title' => $validated['title'],
//             'content' => $validated['content'],
//             'image' => $imagePath,
//         ]);

//         return redirect()
//             ->back()
//             ->with('success', 'Diskusi berhasil dibuat!');
//     }

//     public function reply(Request $request, string $slug, Discussion $discussion): RedirectResponse
//     {
//         $user = $request->user();

//         // Validate request
//         $validated = $request->validate([
//             'content' => 'required|string',
//             'image' => 'nullable|image|mimes:jpeg,jpg,png,gif|max:2048',
//         ]);

//         // Get the course
//         $kelas = Kelas::query()
//             ->where('slug', $slug)
//             ->firstOrFail();

//         // Check if user is enrolled
//         $enrollment = Enrollment::query()
//             ->where('user_id', $user->id)
//             ->where('kelas_id', $kelas->id)
//             ->where('status', 'active')
//             ->firstOrFail();

//         // Handle image upload if exists
//         $imagePath = null;
//         if ($request->hasFile('image')) {
//             $imagePath = $request->file('image')->store('discussions', 'public');
//         }

//         // Create reply
//         Discussion::create([
//             'kelas_id' => $kelas->id,
//             'user_id' => $user->id,
//             'parent_id' => $discussion->id,
//             'content' => $validated['content'],
//             'image' => $imagePath,
//         ]);

//         return redirect()
//             ->back()
//             ->with('success', 'Balasan berhasil dikirim!');
//     }
// }

// discusssioncontroller.php
namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Discussion;
use App\Models\Enrollment;
use App\Models\Kelas;
use App\Services\ImageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;



class DiscussionController extends Controller
{
    public function __construct(private readonly ImageService $imageService)
    {
    }

    public function index(Request $request, string $slug): Response
    {
        $user = $request->user();

        // Get the course
        $kelas = Kelas::query()
            ->where('slug', $slug)
            ->firstOrFail();

        // Check if user is enrolled
        $enrollment = Enrollment::query()
            ->where('user_id', $user->id)
            ->where('kelas_id', $kelas->id)
            ->where('status', 'active')
            ->firstOrFail();

        // Get discussions (only parent discussions, not replies)
        $discussions = Discussion::query()
            ->with([
                'user:id,name,avatar',
                // ✅ FIX: removed whereNull('parent_id') — replies DO have a parent_id
                // 'replies' => fn($q) => $q
                //     ->with(['user:id,name,avatar', 'replies.user:id,name,avatar'])
                //     ->latest(),
                'replies' => fn($q) => $q
                    ->with(['user:id,name,avatar', 'replies.user:id,name,avatar'])
                    ->oldest(),
            ])
            ->where('kelas_id', $kelas->id)
            ->whereNull('parent_id') // only top-level discussions
            ->latest()
            ->get()
            ->map(function ($discussion) {
                return [
                    'id'           => $discussion->id,
                    'title'        => $discussion->title,
                    'content'      => $discussion->content,
                    'image'        => $discussion->image ? $this->imageService->url($discussion->image) : null,
                    'isResolved'   => $discussion->is_resolved,
                    'createdAt'    => $discussion->created_at->diffForHumans(),
                    'user'         => [
                        'id'     => $discussion->user->id,
                        'name'   => $discussion->user->name,
                        'avatar' => $discussion->user->avatar ? $this->imageService->url($discussion->user->avatar) : null,
                    ],
                    // ✅ FIX: count from already-loaded relation, not a new query
                    'repliesCount' => $discussion->replies->count(),
                    'replies'      => $discussion->replies->map(function ($reply) {
                        return [
                            'id'        => $reply->id,
                            'content'   => $reply->content,
                            'image'     => $reply->image ? $this->imageService->url($reply->image) : null,
                            'createdAt' => $reply->created_at->diffForHumans(),
                            'user'      => [
                                'id'     => $reply->user->id,
                                'name'   => $reply->user->name,
                                'avatar' => $reply->user->avatar ? $this->imageService->url($reply->user->avatar) : null,
                            ],
                            'replies'   => $reply->replies->map(function ($sub) {
                                return [
                                    'id'        => $sub->id,
                                    'content'   => $sub->content,
                                    'image'     => $sub->image ? $this->imageService->url($sub->image) : null,
                                    'createdAt' => $sub->created_at->diffForHumans(),
                                    'user'      => [
                                        'id'     => $sub->user->id,
                                        'name'   => $sub->user->name,
                                        'avatar' => $sub->user->avatar ? $this->imageService->url($sub->user->avatar) : null,
                                    ],
                                ];
                            }),
                        ];
                    }),
                ];
            });

        return Inertia::render('user/learn/discussion', [
            'course' => [
                'id' => $kelas->id,
                'title' => $kelas->title,
                'slug' => $kelas->slug,
            ],
            'discussions' => $discussions,
        ]);
    }

    /**
     * Show single discussion with replies
     */
    public function show(Request $request, string $slug, Discussion $discussion): Response
    {
        $user = $request->user();

        $kelas = Kelas::query()
            ->where('slug', $slug)
            ->firstOrFail();

        $enrollment = Enrollment::query()
            ->where('user_id', $user->id)
            ->where('kelas_id', $kelas->id)
            ->where('status', 'active')
            ->firstOrFail();

        abort_if($discussion->kelas_id !== $kelas->id, 404);

        // ✅ FIX: removed whereNull('parent_id') from replies load
        $discussion->load([
            'user:id,name,avatar',
            'replies' => fn($query) => $query
                ->with(['user:id,name,avatar', 'replies.user:id,name,avatar'])
                ->latest(),
        ]);

        $discussionData = [
            'id'           => $discussion->id,
            'title'        => $discussion->title,
            'content'      => $discussion->content,
            'image'        => $discussion->image ? $this->imageService->url($discussion->image) : null,
            'isResolved'   => $discussion->is_resolved,
            'createdAt'    => $discussion->created_at->format('d M Y H:i'),
            'updatedAt'    => $discussion->updated_at->format('d M Y H:i'),
            'user'         => [
                'id'     => $discussion->user->id,
                'name'   => $discussion->user->name,
                'avatar' => $discussion->user->avatar ? $this->imageService->url($discussion->user->avatar) : null,
            ],
            // ✅ FIX: use loaded relation count, not a fresh query
            'repliesCount' => $discussion->replies->count(),
            'replies'      => $discussion->replies->map(function ($reply) {
                return [
                    'id'        => $reply->id,
                    'content'   => $reply->content,
                    'image'     => $reply->image ? $this->imageService->url($reply->image) : null,
                    'createdAt' => $reply->created_at->format('d M Y H:i'),
                    'user'      => [
                        'id'     => $reply->user->id,
                        'name'   => $reply->user->name,
                        'avatar' => $reply->user->avatar ? $this->imageService->url($reply->user->avatar) : null,
                    ],
                    'replies'   => $reply->replies->map(function ($subReply) {
                        return [
                            'id'        => $subReply->id,
                            'content'   => $subReply->content,
                            'image'     => $subReply->image ? $this->imageService->url($subReply->image) : null,
                            'createdAt' => $subReply->created_at->format('d M Y H:i'),
                            'user'      => [
                                'id'     => $subReply->user->id,
                                'name'   => $subReply->user->name,
                                'avatar' => $subReply->user->avatar ? $this->imageService->url($subReply->user->avatar) : null,
                            ],
                        ];
                    }),
                ];
            }),
        ];

        return Inertia::render('user/learn/discussion-show', [
            'course' => [
                'id' => $kelas->id,
                'title' => $kelas->title,
                'slug' => $kelas->slug,
            ],
            'discussion' => $discussionData,
        ]);
    }

    public function store(Request $request, string $slug): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'title'   => 'required|string|max:255',
            'content' => 'required|string',
            'image'   => 'nullable|image|mimes:jpeg,jpg,png,gif|max:2048',
        ]);

        $kelas = Kelas::query()
            ->where('slug', $slug)
            ->firstOrFail();

        $enrollment = Enrollment::query()
            ->where('user_id', $user->id)
            ->where('kelas_id', $kelas->id)
            ->where('status', 'active')
            ->firstOrFail();

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('discussions', 'public');
        }

        Discussion::create([
            'kelas_id' => $kelas->id,
            'user_id'  => $user->id,
            'title'    => $validated['title'],
            'content'  => $validated['content'],
            'image'    => $imagePath,
        ]);

        return redirect()
            ->back()
            ->with('success', 'Diskusi berhasil dibuat!');
    }

    public function reply(Request $request, string $slug, Discussion $discussion): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'content' => 'required|string',
            'image'   => 'nullable|image|mimes:jpeg,jpg,png,gif|max:2048',
        ]);

        $kelas = Kelas::query()
            ->where('slug', $slug)
            ->firstOrFail();

        $enrollment = Enrollment::query()
            ->where('user_id', $user->id)
            ->where('kelas_id', $kelas->id)
            ->where('status', 'active')
            ->firstOrFail();

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('discussions', 'public');
        }

        Discussion::create([
            'kelas_id'  => $kelas->id,
            'user_id'   => $user->id,
            'parent_id' => $discussion->id,
            'content'   => $validated['content'],
            'image'     => $imagePath,
        ]);

        return redirect()
            ->back()
            ->with('success', 'Balasan berhasil dikirim!');
    }
}