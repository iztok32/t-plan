<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\EmployeeContract;
use App\Models\EmployeeDocument;
use App\Models\EmployeeQualification;
use App\Models\EmployeeWorkPermit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * Zbere pretečene in kmalu potekajoče veljavnosti aktivnih zaposlenih:
 * pogodbe za določen čas, kvalifikacije, HR dokumente in dovoljenja za delo. Upošteva dovoljenja
 * uporabnika in izpusti zapise, ki so že nadomeščeni z novejšimi.
 */
class EmployeeExpiryService
{
    public const EXPIRED = 'expired';

    public const EXPIRING = 'expiring';

    public function warningDays(): int
    {
        return (int) setting('hr.expiry_warning_days', 30);
    }

    /**
     * @return Collection<int, array{employee_id: int, employee_name: string, kind: string, title: string, date: string, days_left: int, status: string}>
     */
    public function items(User $user, ?int $warningDays = null): Collection
    {
        $warningDays ??= $this->warningDays();
        $today = CarbonImmutable::today();
        $limit = $today->addDays($warningDays);

        $withContracts = $user->hasPermission('employee-contracts.view');
        $withDocuments = $user->hasPermission('employee-documents.view');
        $withPermits = $user->hasPermission('employee-permits.view');

        $employees = Employee::active()
            ->with('qualifications')
            ->when($withContracts, fn ($q) => $q->with('contracts'))
            ->when($withDocuments, fn ($q) => $q->with('documents.documentType'))
            ->when($withPermits, fn ($q) => $q->with('workPermits'))
            ->get();

        $items = collect();
        $add = function (Employee $e, string $kind, string $title, $date) use ($items, $today, $limit) {
            $date = CarbonImmutable::parse($date);
            if ($date->greaterThan($limit)) {
                return;
            }
            $daysLeft = (int) $today->diffInDays($date, false);
            $items->push([
                'employee_id' => $e->id,
                'employee_name' => $e->full_name,
                'kind' => $kind,
                'title' => $title,
                'date' => $date->toDateString(),
                'days_left' => $daysLeft,
                'status' => $daysLeft < 0 ? self::EXPIRED : self::EXPIRING,
            ]);
        };

        foreach ($employees as $e) {
            foreach ($e->qualifications as $q) {
                /** @var EmployeeQualification $q */
                if ($q->expires_at && ! $this->qualificationRenewed($q, $e->qualifications)) {
                    $add($e, 'qualification', $q->title, $q->expires_at);
                }
            }

            if ($withContracts) {
                foreach ($e->contracts as $c) {
                    /** @var EmployeeContract $c */
                    $superseded = $e->contracts->contains(fn (EmployeeContract $o) => $o->id !== $c->id
                        && ($o->end_date === null || $o->end_date->greaterThan($c->end_date ?? $o->end_date)));
                    if ($c->end_date && ! $superseded) {
                        $add($e, 'contract', __($c->type->label()), $c->end_date);
                    }
                }
            }

            if ($withDocuments) {
                foreach ($e->documents as $d) {
                    /** @var EmployeeDocument $d */
                    $superseded = $e->documents->contains(fn (EmployeeDocument $o) => $o->id !== $d->id
                        && $o->document_type_id === $d->document_type_id
                        && ($o->valid_to === null || $o->valid_to->greaterThan($d->valid_to ?? $o->valid_to)));
                    if ($d->valid_to && ! $superseded) {
                        $add($e, 'document', $d->title, $d->valid_to);
                    }
                }
            }

            if ($withPermits) {
                foreach ($e->workPermits as $p) {
                    /** @var EmployeeWorkPermit $p */
                    $superseded = $e->workPermits->contains(fn (EmployeeWorkPermit $o) => $o->id !== $p->id
                        && $o->type === $p->type
                        && ($o->valid_to === null || $o->valid_to->greaterThan($p->valid_to ?? $o->valid_to)));
                    if ($p->valid_to && ! $superseded) {
                        $add($e, 'permit', trim(__($p->type->label()).' '.$p->number), $p->valid_to);
                    }
                }
            }
        }

        return $items->sortBy('days_left')->values();
    }

    /** @param Collection<int, EmployeeQualification> $all */
    private function qualificationRenewed(EmployeeQualification $q, Collection $all): bool
    {
        return $all->contains(fn (EmployeeQualification $o) => $o->id !== $q->id
            && mb_strtolower(trim($o->title)) === mb_strtolower(trim($q->title))
            && ($o->expires_at === null || $o->expires_at->greaterThan($q->expires_at)));
    }
}
