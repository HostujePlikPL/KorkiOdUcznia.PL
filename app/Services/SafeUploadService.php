<?php

namespace App\Services;

use Closure;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SafeUploadService
{
    private const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

    private const ALLOWED_ATTACHMENT_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'txt', 'doc', 'docx'];

    /**
     * Reguły walidacji obrazów działające zarówno z rozszerzeniem fileinfo, jak i bez niego.
     *
     * @return array<int, mixed>
     */
    public static function imageRules(bool $required = true, int $maxKb = 2048): array
    {
        return [
            $required ? 'required' : 'nullable',
            'file',
            'max:'.$maxKb,
            self::imageValidator(),
        ];
    }

    /**
     * Reguły walidacji załączników wiadomości działające także bez php_fileinfo.
     *
     * @return array<int, mixed>
     */
    public static function attachmentRules(int $maxKb = 5120): array
    {
        return [
            'nullable',
            'file',
            'max:'.$maxKb,
            self::attachmentValidator(),
        ];
    }

    /**
     * Zapisuje plik bez wywoływania Symfony MimeTypes / Flysystem FinfoMimeTypeDetector przy braku fileinfo.
     */
    public static function store(UploadedFile $file, string $directory, string $disk = 'public'): string
    {
        $ext = self::resolveSafeExtension($file);
        $filename = Str::random(40).'.'.$ext;
        $directory = trim($directory, '/\\');

        if (extension_loaded('fileinfo')) {
            return (string) Storage::disk($disk)->putFileAs($directory, $file, $filename);
        }

        $root = rtrim((string) config("filesystems.disks.{$disk}.root", storage_path('app/public')), '/\\');
        $targetDir = $root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $directory);
        File::ensureDirectoryExists($targetDir);
        $file->move($targetDir, $filename);

        return $directory.'/'.$filename;
    }

    public static function deleteIfExists(?string $path, string $disk = 'public'): void
    {
        if (! $path) {
            return;
        }

        if (extension_loaded('fileinfo')) {
            if (Storage::disk($disk)->exists($path)) {
                Storage::disk($disk)->delete($path);
            }

            return;
        }

        $fullPath = self::absolutePath($path, $disk);
        if (File::exists($fullPath)) {
            File::delete($fullPath);
        }
    }

    public static function exists(?string $path, string $disk = 'public'): bool
    {
        if (! $path) {
            return false;
        }

        if (extension_loaded('fileinfo')) {
            return Storage::disk($disk)->exists($path);
        }

        return File::exists(self::absolutePath($path, $disk));
    }

    public static function publicUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (extension_loaded('fileinfo')) {
            return Storage::disk('public')->url($path);
        }

        return asset('storage/'.ltrim($path, '/'));
    }

    public static function downloadLocal(string $path, string $downloadName, ?string $mimeType = null): BinaryFileResponse|StreamedResponse
    {
        if (extension_loaded('fileinfo')) {
            return Storage::disk('local')->download(
                $path,
                $downloadName,
                ['Content-Type' => $mimeType ?? 'application/octet-stream']
            );
        }

        return response()->download(
            self::absolutePath($path, 'local'),
            $downloadName,
            ['Content-Type' => $mimeType ?? 'application/octet-stream']
        );
    }

    /**
     * Rozpoznaje MIME type na podstawie nagłówków binarnych / rozszerzenia, bez rzucania wyjątku przy braku fileinfo.
     */
    public static function detectMimeType(UploadedFile $file): string
    {
        if (extension_loaded('fileinfo')) {
            $mime = $file->getMimeType();
            if (is_string($mime) && $mime !== '') {
                return $mime;
            }
        }

        $ext = self::resolveSafeExtension($file);

        return match ($ext) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            'pdf' => 'application/pdf',
            'txt' => 'text/plain',
            'doc' => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            default => 'application/octet-stream',
        };
    }

    private static function absolutePath(string $path, string $disk): string
    {
        $root = rtrim((string) config("filesystems.disks.{$disk}.root", storage_path('app/public')), '/\\');

        return $root.DIRECTORY_SEPARATOR.str_replace(['/', '\\'], DIRECTORY_SEPARATOR, ltrim($path, '/\\'));
    }

    private static function imageValidator(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! $value instanceof UploadedFile || ! $value->isValid()) {
                $fail('Przesłany plik graficzny jest nieprawidłowy.');

                return;
            }

            $ext = strtolower($value->getClientOriginalExtension());
            if (! in_array($ext, self::ALLOWED_IMAGE_EXTENSIONS, true)) {
                $fail('Obsługiwane formaty zdjęć to JPG, PNG oraz WebP.');

                return;
            }

            if (! self::isValidImageContent($value->getRealPath())) {
                $fail('Plik nie jest prawidłowym obrazem JPG, PNG lub WebP.');

                return;
            }

            if (extension_loaded('fileinfo')) {
                $mime = $value->getMimeType();
                if (! in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
                    $fail('Obsługiwane formaty zdjęć to JPG, PNG oraz WebP.');
                }
            }
        };
    }

    private static function attachmentValidator(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! $value instanceof UploadedFile || ! $value->isValid()) {
                $fail('Przesłany załącznik jest nieprawidłowy.');

                return;
            }

            $ext = strtolower($value->getClientOriginalExtension());
            if (! in_array($ext, self::ALLOWED_ATTACHMENT_EXTENSIONS, true)) {
                $fail('Dozwolone formaty załączników: JPG, PNG, WebP, PDF, TXT, DOC, DOCX.');

                return;
            }

            if (in_array($ext, self::ALLOWED_IMAGE_EXTENSIONS, true) && ! self::isValidImageContent($value->getRealPath())) {
                $fail('Przesłany obraz załącznika jest uszkodzony lub nieprawidłowy.');

                return;
            }

            if ($ext === 'pdf') {
                $head = self::readHeader($value->getRealPath(), 5);
                if (! str_starts_with($head, '%PDF-')) {
                    $fail('Przesłany plik PDF jest nieprawidłowy.');
                }
            }
        };
    }

    private static function isValidImageContent(string|false $realPath): bool
    {
        if (! is_string($realPath) || $realPath === '' || ! is_file($realPath)) {
            return false;
        }

        $info = @getimagesize($realPath);
        if (is_array($info) && in_array($info[2] ?? 0, [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            return true;
        }

        $head = self::readHeader($realPath, 12);

        if (str_starts_with($head, "\xFF\xD8\xFF")) {
            return true;
        }

        if (str_starts_with($head, "\x89PNG\r\n\x1A\n")) {
            return true;
        }

        if (strlen($head) >= 12 && substr($head, 0, 4) === 'RIFF' && substr($head, 8, 4) === 'WEBP') {
            return true;
        }

        return false;
    }

    private static function resolveSafeExtension(UploadedFile $file): string
    {
        $realPath = $file->getRealPath();
        if (is_string($realPath) && is_file($realPath)) {
            $head = self::readHeader($realPath, 12);
            if (str_starts_with($head, "\xFF\xD8\xFF")) {
                return 'jpg';
            }
            if (str_starts_with($head, "\x89PNG\r\n\x1A\n")) {
                return 'png';
            }
            if (strlen($head) >= 12 && substr($head, 0, 4) === 'RIFF' && substr($head, 8, 4) === 'WEBP') {
                return 'webp';
            }
        }

        $ext = strtolower($file->getClientOriginalExtension());
        if (in_array($ext, self::ALLOWED_ATTACHMENT_EXTENSIONS, true)) {
            return $ext === 'jpeg' ? 'jpg' : $ext;
        }

        return 'bin';
    }

    private static function readHeader(string $path, int $bytes): string
    {
        $handle = @fopen($path, 'rb');
        if (! $handle) {
            return '';
        }
        $data = (string) fread($handle, $bytes);
        fclose($handle);

        return $data;
    }
}
