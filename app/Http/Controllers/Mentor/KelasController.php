<?php

namespace App\Http\Controllers\Mentor;

use App\Http\Controllers\Controller;
use App\Models\Benefit;
use App\Models\Category;
use App\Models\Kelas;
use App\Models\Level;
use App\Models\Quiz;
use App\Models\Type;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use Inertia\Inertia;

class KelasController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:mentor');
    }

    public function index()
    {
        $mentor = auth()->user();

        $kelas = Kelas::with(['category:id,name', 'type:id,name', 'level:id,name'])
            ->where('user_id', $mentor->id)
            ->withCount([
                'transactions as total_sales' => fn ($query) => $query->paid(),
            ])
            ->withSum([
                'transactions as total_revenue' => fn ($query) => $query->paid(),
            ], 'total')
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Kelas $kelas) {
                $kelas->total_revenue = (float) ($kelas->total_revenue ?? 0);
                return $kelas;
            });

        return Inertia::render('kelas/index', [
            'kelas' => $kelas,
            'categories' => Category::select('id', 'name')->get(),
            'types' => Type::select('id', 'name')->get(),
            'levels' => Level::select('id', 'name')->get(),
            'canManage' => true,
            'isMentor' => true,
            'canReview' => false,
            'basePath' => '/mentor/kelas',
        ]);
    }

    public function create()
    {
        return Inertia::render('kelas/create', [
            'categories' => Category::select('id', 'name')->get(),
            'types' => Type::select('id', 'name')->get(),
            'levels' => Level::select('id', 'name')->get(),
            'benefits' => Benefit::select('id', 'name')->get(),
            'basePath' => '/mentor/kelas',
        ]);
    }

    public function store(Request $request)
    {
        $mentor = auth()->user();

        $validated = $this->validateRequest($request);
        $validated['discount'] = $validated['discount'] ?? 0;
        DB::beginTransaction();

        try {
            if ($request->hasFile('image')) {
                $validated['image'] = $request->file('image')->store('kelas', 'public');
            }

            $validated['user_id'] = $mentor->id;
            $validated['slug'] = Str::slug($validated['title']);
            $validated['status'] = $validated['status'] ?? Kelas::STATUS_PENDING;

            $kelas = Kelas::create($validated);

            $this->syncSections($kelas, $validated['sections'] ?? []);
            $this->syncQuizzes($kelas, $validated['quizzes'] ?? []);
            $this->syncBenefits($kelas, $validated['benefits'] ?? []);

            DB::commit();

            return redirect()->route('mentor.kelas.index')
                ->with('success', 'Kelas telah disimpan dan menunggu persetujuan admin.');
        } catch (\Throwable $e) {
            DB::rollBack();
            throw ValidationException::withMessages([
                'error' => 'Gagal menyimpan kelas: ' . $e->getMessage(),
            ]);
        }
    }

    public function show(Kelas $kelas)
    {
        $this->authorizeOwnership($kelas);

        $kelas->load([
            'category:id,name',
            'type:id,name',
            'level:id,name',
            'user:id,name,email',
            'sections.videos',
            'quizzes.quizAnswers',
            'benefits:id,name',
            'transactions' => fn ($query) => $query->paid()->with('user:id,name,email')->latest()->limit(5),
            'enrollments' => fn ($query) => $query->with('user:id,name,email')->latest()->limit(5),
            'discussions' => fn ($query) => $query->with('user:id,name')->latest()->limit(5),
            'reviews' => fn ($query) => $query->published()->with('user:id,name')->latest()->limit(5),
        ]);

        // Calculate statistics
        $stats = [
            'total_students' => $kelas->enrollments()->count(),
            'total_sales' => $kelas->transactions()->paid()->count(),
            'total_revenue' => $kelas->transactions()->paid()->sum('total'),
            'total_discussions' => $kelas->discussions()->count(),
            'total_reviews' => $kelas->reviews()->published()->count(),
            'average_rating' => $kelas->averageRating(),
            'total_videos' => $kelas->sections->sum(fn ($section) => $section->videos->count()),
            'total_quizzes' => $kelas->quizzes->count(),
        ];

        return Inertia::render('Mentor/Kelas/Show', [
            'kelas' => $kelas,
            'stats' => $stats,
            'canManage' => true,
            'canReview' => false,
            'basePath' => '/mentor/kelas',
        ]);
    }

    public function edit(Kelas $kelas)
    {
        $this->authorizeOwnership($kelas);

        $kelas->load(['sections.videos', 'quizzes.quizAnswers', 'benefits']);

        return Inertia::render('kelas/edit', [
            'kelas' => $kelas,
            'categories' => Category::select('id', 'name')->get(),
            'types' => Type::select('id', 'name')->get(),
            'levels' => Level::select('id', 'name')->get(),
            'benefits' => Benefit::select('id', 'name')->get(),
            'basePath' => '/mentor/kelas',
        ]);
    }

    public function update(Request $request, Kelas $kelas)
    {
        $this->authorizeOwnership($kelas);

        $validated = $this->validateRequest($request, true);
        $validated['discount'] = $validated['discount'] ?? 0;

        if ($kelas->status === Kelas::STATUS_APPROVED) {
            $validated['status'] = Kelas::STATUS_DRAFT;
            $validated['approved_at'] = null;
            $validated['rejected_at'] = null;
            $validated['rejected_reason'] = null;
        }

        DB::beginTransaction();

        try {
            if ($request->hasFile('image')) {
                if ($kelas->image) {
                    Storage::disk('public')->delete($kelas->image);
                }
                $validated['image'] = $request->file('image')->store('kelas', 'public');
            }

            $validated['slug'] = Str::slug($validated['title']);

            $kelas->update($validated);

            $this->syncSections($kelas, $validated['sections'] ?? []);
            $this->syncQuizzes($kelas, $validated['quizzes'] ?? []);
            $this->syncBenefits($kelas, $validated['benefits'] ?? []);

            DB::commit();

            return redirect()->route('mentor.kelas.index')
                ->with('success', 'Kelas berhasil diperbarui.');
        } catch (\Throwable $e) {
            DB::rollBack();
            throw ValidationException::withMessages([
                'error' => 'Gagal memperbarui kelas: ' . $e->getMessage(),
            ]);
        }
    }

    public function destroy(Kelas $kelas)
    {
        $this->authorizeOwnership($kelas);

        if ($kelas->image) {
            Storage::disk('public')->delete($kelas->image);
        }

        $kelas->delete();

        return redirect()->route('mentor.kelas.index')->with('success', 'Kelas berhasil dihapus.');
    }

    protected function validateRequest(Request $request, bool $isUpdate = false): array
    {
        $statusRule = $isUpdate
            ? Rule::in([Kelas::STATUS_DRAFT, Kelas::STATUS_PENDING, Kelas::STATUS_APPROVED, Kelas::STATUS_REJECTED])
            : Rule::in([Kelas::STATUS_DRAFT, Kelas::STATUS_PENDING]);

        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'exists:categories,id'],
            'type_id' => ['required', 'exists:types,id'],
            'level_id' => ['required', 'exists:levels,id'],
            'price' => ['required', 'numeric', 'min:0'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'desc' => ['nullable', 'string'],
            'body' => ['nullable', 'string'],
            'status' => ['required', $statusRule],
            'image' => [$isUpdate ? 'nullable' : 'required', File::image()->max(5 * 1024)],
            'benefits' => ['nullable', 'array'],
            'benefits.*' => ['required', 'exists:benefits,id'],
            'sections' => ['nullable', 'array'],
            'sections.*.id' => ['nullable', 'exists:sections,id'],
            'sections.*.title' => ['required', 'string', 'max:255'],
            'sections.*.videos' => ['nullable', 'array'],
            'sections.*.videos.*.id' => ['nullable', 'exists:videos,id'],
            'sections.*.videos.*.title' => ['required', 'string', 'max:255'],
            'sections.*.videos.*.video' => ['required', 'url'],
            'quizzes' => ['nullable', 'array'],
            'quizzes.*.id' => ['nullable', 'exists:quizzes,id'],
            'quizzes.*.question' => ['required', 'string'],
            'quizzes.*.image' => ['nullable', File::image()->max(5 * 1024)],
            'quizzes.*.answers' => ['required', 'array', 'min:4'],
            'quizzes.*.answers.*.id' => ['nullable', 'exists:quiz_answers,id'],
            'quizzes.*.answers.*.answer' => ['required', 'string'],
            'quizzes.*.answers.*.point' => ['required', 'integer', 'min:0'],
        ]);
    }

    protected function syncSections(Kelas $kelas, array $sections): void
    {
        $existingIds = [];

        foreach ($sections as $sectionData) {
            $section = isset($sectionData['id'])
                ? $kelas->sections()->where('id', $sectionData['id'])->firstOrFail()
                : $kelas->sections()->create(['title' => $sectionData['title']]);

            $section->update(['title' => $sectionData['title']]);
            $existingIds[] = $section->id;

            $videoIds = [];
            foreach ($sectionData['videos'] ?? [] as $videoData) {
                $video = isset($videoData['id'])
                    ? $section->videos()->where('id', $videoData['id'])->firstOrFail()
                    : $section->videos()->create([
                        'title' => $videoData['title'],
                        'video' => $videoData['video'],
                    ]);

                $video->update([
                    'title' => $videoData['title'],
                    'video' => $videoData['video'],
                ]);

                $videoIds[] = $video->id;
            }

            $section->videos()->whereNotIn('id', $videoIds)->delete();
        }

        $kelas->sections()->whereNotIn('id', $existingIds)->delete();
    }

    protected function syncQuizzes(Kelas $kelas, array $quizzes): void
    {
        $existingIds = [];

        foreach ($quizzes as $quizData) {
            // Handle new image upload
            if (isset($quizData['image']) && $quizData['image'] instanceof \Illuminate\Http\UploadedFile) {
                // Delete old image if updating existing quiz
                if (isset($quizData['id'])) {
                    $existingQuiz = $kelas->quizzes()->where('id', $quizData['id'])->first();
                    if ($existingQuiz && $existingQuiz->image) {
                        Storage::disk('public')->delete($existingQuiz->image);
                    }
                }
                $quizData['image'] = $quizData['image']->store('quizzes', 'public');
            } elseif (!isset($quizData['image']) || $quizData['image'] === null || $quizData['image'] === '') {
                // If no image provided, remove it from payload to keep existing image
                unset($quizData['image']);
            }

            $payload = Arr::except($quizData, ['answers']);

            $quiz = isset($quizData['id'])
                ? $kelas->quizzes()->where('id', $quizData['id'])->firstOrFail()
                : $kelas->quizzes()->create($payload);

            $quiz->update($payload);
            $existingIds[] = $quiz->id;

            $this->syncQuizAnswers($quiz, $quizData['answers'] ?? []);
        }

        $kelas->quizzes()->whereNotIn('id', $existingIds)->delete();
    }

    private function syncQuizAnswers(Quiz $quiz, array $answers): void
    {
        $answerIds = [];

        foreach ($answers as $answerData) {
            if (isset($answerData['id'])) {
                // Update existing answer
                $answer = $quiz->quizAnswers()->where('id', $answerData['id'])->first();
                if ($answer) {
                    $answer->update([
                        'answer' => $answerData['answer'],
                        'point' => $answerData['point'],
                    ]);
                    $answerIds[] = $answer->id;
                }
            } else {
                // Create new answer
                $answer = $quiz->quizAnswers()->create([
                    'answer' => $answerData['answer'],
                    'point' => $answerData['point'],
                ]);
                $answerIds[] = $answer->id;
            }
        }

        if (! empty($answerIds)) {
            $quiz->quizAnswers()->whereNotIn('id', $answerIds)->delete();
        } else {
            $quiz->quizAnswers()->delete();
        }
    }

    protected function syncBenefits(Kelas $kelas, array $benefitIds): void
    {
        $kelas->benefits()->sync($benefitIds);
    }

    protected function authorizeOwnership(Kelas $kelas): void
    {
        abort_if($kelas->user_id !== auth()->id(), 403);
    }
}
