<?php

namespace App\Models\Concerns;

use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * Ena priloga na zapis, shranjena na zasebnem disku (ni dosegljiva prek /storage).
 * Datoteko vrača EmployeeFileController po preverjanju dovoljenj.
 */
trait HasPrivateAttachment
{
    use InteractsWithMedia;

    public const ATTACHMENT_COLLECTION = 'attachment';

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection(self::ATTACHMENT_COLLECTION)
            ->useDisk('local')
            ->singleFile();
    }

    public function attachment(): ?Media
    {
        return $this->getFirstMedia(self::ATTACHMENT_COLLECTION);
    }
}
